import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import worker from "../src/worker.ts";

const root = fileURLToPath(new URL("..", import.meta.url));
const read = (path: string): string => readFileSync(join(root, path), "utf8");
const pages = ["index.html", "examples.html", "supported.html", "license.html"];

const headers = read("public/_headers");
const blocks = headers
    .split(/\r?\n\s*\r?\n/)
    .map((block) => block.split(/\r?\n/).filter((line) => line.trim() && !line.trim().startsWith("#")))
    .filter((block) => block.length > 0);
const rootBlocks = blocks.filter((block) => block[0]?.trim() === "/*");
assert.equal(rootBlocks.length, 1, "_headers defines exactly one /* block");
const rootBlock = rootBlocks[0]!;

const rootHeaders = new Map<string, string[]>();
for (const line of rootBlock.slice(1)) {
    const match = line.trim().match(/^([^:]+):\s*(.+)$/);
    const name = match?.[1];
    const value = match?.[2];
    assert.ok(name && value, `valid header line: ${line}`);
    const key = name.trim().toLowerCase();
    rootHeaders.set(key, [...(rootHeaders.get(key) ?? []), value.trim()]);
}
const header = (name: string): string => {
    const values = rootHeaders.get(name.toLowerCase()) ?? [];
    assert.equal(values.length, 1, `_headers defines ${name} once in /*`);
    return values[0] as string;
};

assert.equal(header("permissions-policy"), "camera=(), microphone=(), geolocation=(), payment=()");
assert.equal(header("cross-origin-resource-policy"), "same-origin");
assert.equal(header("cross-origin-opener-policy"), "same-origin");
assert.equal(header("strict-transport-security"), "max-age=31536000; includeSubDomains");
assert.equal(header("x-content-type-options"), "nosniff");
assert.equal(header("x-frame-options"), "DENY");
assert.equal(header("referrer-policy"), "no-referrer");

const csp = header("content-security-policy");
const directiveParts = csp.split(";").map((part) => part.trim()).filter(Boolean);
const directiveNames = directiveParts.map((part) => part.split(/\s+/)[0] ?? "");
assert.equal(new Set(directiveNames).size, directiveNames.length, "CSP directives are unique");
const directive = (name: string): string[] => {
    const part = directiveParts.find((value) => value.split(/\s+/)[0] === name);
    assert.ok(part, `CSP defines ${name}`);
    return part.split(/\s+/).slice(1);
};
assert.deepEqual(directive("default-src"), ["'none'"]);
const scriptSrc = directive("script-src");
assert.ok(scriptSrc.includes("'self'"), "script-src allows same-origin scripts");
assert.ok(!scriptSrc.includes("'unsafe-inline'"), "script-src forbids unsafe-inline");
assert.ok(!scriptSrc.includes("'unsafe-eval'"), "script-src forbids unsafe-eval");
const styleSrc = directive("style-src");
assert.ok(styleSrc.includes("'self'"), "style-src allows same-origin styles");
assert.ok(!styleSrc.includes("'unsafe-inline'"), "style-src forbids unsafe-inline");
assert.ok(!styleSrc.includes("'unsafe-eval'"), "style-src forbids unsafe-eval");
assert.deepEqual(directive("img-src"), ["'self'"]);
assert.deepEqual(directive("font-src"), ["'self'"]);
assert.deepEqual(directive("connect-src"), ["'self'"]);
assert.deepEqual(directive("manifest-src"), ["'self'"]);
assert.deepEqual(directive("worker-src"), ["'none'"]);
assert.deepEqual(directive("base-uri"), ["'none'"]);
assert.deepEqual(directive("form-action"), ["'none'"]);
assert.deepEqual(directive("frame-ancestors"), ["'none'"]);
assert.ok(directiveParts.includes("upgrade-insecure-requests"), "CSP upgrades insecure requests");

const scriptHashes = new Set<string>();
const styleHashes = new Set<string>();
for (const page of pages) {
    const html = read(page).replace(/<!--[\s\S]*?-->/g, "");
    assert.match(html, /id="boot-loader"/, `${page} shows boot loading feedback`);
    assert.match(html, /<meta name="referrer" content="no-referrer">/, `${page} sets a no-referrer policy`);

    let inlineScripts = 0;
    for (const match of html.matchAll(/<script\b((?:[^>"']|"[^"]*"|'[^']*')*)>([\s\S]*?)<\/script\s*>/gi)) {
        const attrs = match[1] ?? "";
        const body = match[2]?.replace(/\r\n?/g, "\n") ?? "";
        if (/\bsrc\s*=/i.test(attrs) || !body.trim()) continue;
        inlineScripts += 1;
        const hash = `'sha256-${createHash("sha256").update(body).digest("base64")}'`;
        scriptHashes.add(hash);
        assert.ok(scriptSrc.includes(hash), `${page} inline script hash is allowed by script-src`);
    }
    assert.equal(inlineScripts, 1, `${page} has one inline boot script`);

    let inlineStyles = 0;
    for (const match of html.matchAll(/<style\b([^>]*)>([\s\S]*?)<\/style\s*>/gi)) {
        const attrs = match[1] ?? "";
        const body = match[2]?.replace(/\r\n?/g, "\n") ?? "";
        if (/\bsrc\s*=/i.test(attrs) || !body.trim()) continue;
        inlineStyles += 1;
        const hash = `'sha256-${createHash("sha256").update(body).digest("base64")}'`;
        styleHashes.add(hash);
        assert.ok(styleSrc.includes(hash), `${page} inline style hash is allowed by style-src`);
    }
    assert.equal(inlineStyles, 1, `${page} has one inline boot style`);

    for (const match of html.matchAll(/<(?:script|link)\b[^>]*\b(?:src|href)=["']([^"']+)["']/gi)) {
        const url = match[1] ?? "";
        assert.ok(!/^(?:https?:)?\/\//i.test(url), `${page} must not load a third-party resource: ${url}`);
    }
}
assert.deepEqual(new Set(scriptSrc.filter((value) => value.startsWith("'sha256-"))), scriptHashes, "script-src has exactly the page boot-script hashes");
assert.deepEqual(new Set(styleSrc.filter((value) => value.startsWith("'sha256-"))), styleHashes, "style-src has exactly the page boot-style hashes");

const wrangler = JSON.parse(read("wrangler.jsonc")) as {
    main?: string;
    compatibility_date?: string;
    preview_urls?: boolean;
    assets?: { directory?: string; binding?: string; run_worker_first?: boolean; html_handling?: string };
};
assert.equal(wrangler.main, "src/worker.ts");
assert.equal(wrangler.compatibility_date, "2026-12-23");
assert.equal(wrangler.preview_urls, false);
assert.equal(wrangler.assets?.directory, "dist");
assert.equal(wrangler.assets?.binding, "ASSETS");
assert.equal(wrangler.assets?.run_worker_first, true);
assert.equal(wrangler.assets?.html_handling, "none");
assert.equal(existsSync(join(root, "public/_redirects")), false, "no public/_redirects shadows headers");

function listFiles(dir: string): string[] {
    const files: string[] = [];
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
        const path = join(dir, entry.name);
        if (entry.isDirectory()) files.push(...listFiles(path));
        else if (/\.(?:ts|tsx|css)$/.test(entry.name)) files.push(path);
    }
    return files;
}

const storageKeys = new Set<string>();
for (const file of [...listFiles(join(root, "src")), ...pages.map((page) => join(root, page))]) {
    const text = readFileSync(file, "utf8");
    const name = relative(root, file);
    for (const match of text.matchAll(/["'](msfb-[a-z-]+)["']/g)) storageKeys.add(match[1] as string);
    for (const forbidden of ["document.cookie", "sendBeacon", "new WebSocket", "XMLHttpRequest"]) {
        assert.ok(!text.includes(forbidden), `${name} must not use ${forbidden}`);
    }
    for (const match of text.matchAll(/fetch\(\s*["'`]([^"'`]+)["'`]/g)) {
        assert.ok(!/^(?:https?:)?\/\//i.test(match[1] as string), `${name} must not fetch a third-party URL`);
    }
    if (file.endsWith(".css")) {
        assert.ok(!/@import\s+(?:url\()?\s*["']?https?:/i.test(text), `${name} must not import a third-party stylesheet`);
        assert.ok(!/url\(\s*["']?https?:/i.test(text), `${name} must not load a third-party asset`);
    }
}
assert.deepEqual([...storageKeys].sort(), ["msfb-palette", "msfb-perf", "msfb-settings", "msfb-theme"], "only documented localStorage keys are used");

const seen: Request[] = [];
const env = {
    ASSETS: {
        fetch: async (request: Request) => {
            seen.push(request);
            return new Response("asset", { status: 200, headers: { "content-type": "text/plain" } });
        },
    },
};

const redirect = await worker.fetch(new Request("http://example.com/examples.html?font=1"), env);
assert.equal(redirect.status, 301);
assert.equal(redirect.headers.get("location"), "https://example.com/examples.html?font=1");
assert.equal(seen.length, 0, "HTTP requests are redirected before assets are fetched");

const portRedirect = await worker.fetch(new Request("http://example.com:8080/x"), env);
assert.equal(portRedirect.status, 301);
assert.equal(portRedirect.headers.get("location"), "https://example.com/x");

for (const localUrl of [
    "http://localhost:8787/x",
    "http://LOCALHOST:8787/x",
    "http://localhost.:8787/x",
    "http://foo.localhost:8787/x",
    "http://127.0.0.1:8787/x",
    "http://127.0.0.2:8787/x",
    "http://[::1]:8787/x",
    "http://[0:0:0:0:0:0:0:1]:8787/x",
]) {
    const localRequest = new Request(localUrl);
    const before: number = seen.length;
    const local = await worker.fetch(localRequest, env);
    assert.equal(local.status, 200, `${localUrl} is served over HTTP for local development`);
    assert.equal(seen.length, before + 1);
    assert.equal(seen.at(-1), localRequest);
}

for (const remote of [
    "http://localhost.evil.com/x",
    "http://127.0.0.1.evil.com/x",
    "http://notlocalhost/x",
    "http://localhost@evil.com/x",
]) {
    const before: number = seen.length;
    const response = await worker.fetch(new Request(remote), env);
    assert.equal(response.status, 301, `${remote} must redirect to HTTPS`);
    assert.equal(response.headers.get("location"), remote.replace(/^http:/, "https:").replace("localhost@", ""));
    assert.equal(seen.length, before, `${remote} must not reach assets`);
}

const assetRequest = new Request("https://example.com/assets/app.css");
const asset = await worker.fetch(assetRequest, env);
assert.equal(asset.status, 200);
assert.equal(await asset.text(), "asset");
assert.equal(seen.at(-1), assetRequest, "HTTPS requests delegate to the assets binding");
assert.equal(seen.at(-1)?.url, "https://example.com/assets/app.css");
assert.equal(seen.at(-1)?.method, "GET");

for (const [clean, asset] of [
    ["https://example.com/", "https://example.com/index.html"],
    ["https://example.com/?font=1", "https://example.com/index.html?font=1"],
    ["https://example.com/examples", "https://example.com/examples.html"],
    ["https://example.com/supported", "https://example.com/supported.html"],
    ["https://example.com/license", "https://example.com/license.html"],
] as const) {
    const before: number = seen.length;
    const response = await worker.fetch(new Request(clean, { headers: { "x-test": "1" } }), env);
    assert.equal(response.status, 200);
    assert.equal(seen.length, before + 1);
    assert.equal(seen.at(-1)?.url, asset);
    assert.equal(seen.at(-1)?.headers.get("x-test"), "1");
}

const directHtml = new Request("https://example.com/examples.html");
await worker.fetch(directHtml, env);
assert.equal(seen.at(-1), directHtml, "direct .html requests stay on the asset path");

console.log("security self-check passed");
