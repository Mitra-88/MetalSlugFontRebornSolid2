import { createHash } from "node:crypto";
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const DIST = "dist";
const HEADERS = join(DIST, "_headers");

const hashOf = (body: string): string =>
    `'sha256-${createHash("sha256").update(body.replace(/\r\n?/g, "\n")).digest("base64")}'`;

const pages = readdirSync(DIST).filter((name) => name.endsWith(".html"));
if (pages.length !== 4) throw new Error(`expected 4 built HTML pages, found ${pages.length}`);

const scriptHashes = new Set<string>();
const styleHashes = new Set<string>();
for (const page of pages) {
    const html = readFileSync(join(DIST, page), "utf8").replace(/<!--[\s\S]*?-->/g, "");
    let scripts = 0;
    let styles = 0;
    for (const match of html.matchAll(/<script\b((?:[^>"']|"[^"]*"|'[^']*')*)>([\s\S]*?)<\/script\s*>/gi)) {
        const attrs = match[1] ?? "";
        const body = match[2] ?? "";
        if (/\bsrc\s*=/i.test(attrs) || !body.trim()) continue;
        scripts += 1;
        scriptHashes.add(hashOf(body));
    }
    for (const match of html.matchAll(/<style\b([^>]*)>([\s\S]*?)<\/style\s*>/gi)) {
        const body = match[2] ?? "";
        if (!body.trim()) continue;
        styles += 1;
        styleHashes.add(hashOf(body));
    }
    if (scripts !== 1 || styles !== 1) throw new Error(`${page}: expected one inline script and one inline style, found ${scripts}/${styles}`);
    for (const match of html.matchAll(/<(?:script|link)\b[^>]*\b(?:src|href)=["']([^"']+)["']/gi)) {
        const url = match[1] ?? "";
        if (/^(?:https?:)?\/\//i.test(url)) throw new Error(`${page}: third-party resource ${url}`);
    }
}

const lines = readFileSync(HEADERS, "utf8").split(/\r?\n/);
let cspIndex = -1;
for (let i = 0; i < lines.length; i++) {
    const match = lines[i]?.match(/^(\s*Content-Security-Policy:\s*)(.+)$/);
    if (!match) continue;
    if (cspIndex !== -1) throw new Error("dist/_headers defines Content-Security-Policy more than once");
    cspIndex = i;
    const directives = match[2]!.split(";").map((part) => part.trim()).filter(Boolean);
    const setHashes = (directive: string, hashes: Set<string>): void => {
        const index = directives.findIndex((part) => part.split(/\s+/)[0] === directive);
        if (index === -1) throw new Error(`CSP missing ${directive}`);
        const [name, ...sources] = directives[index]!.split(/\s+/);
        const kept = sources.filter((source) => !source.startsWith("'sha256-"));
        if (!kept.includes("'self'")) throw new Error(`CSP ${directive} must allow 'self'`);
        directives[index] = [name, ...kept, ...[...hashes].sort()].join(" ");
    };
    setHashes("script-src", scriptHashes);
    setHashes("style-src", styleHashes);
    lines[i] = match[1]! + directives.join("; ");
}
if (cspIndex === -1) throw new Error("dist/_headers missing Content-Security-Policy");

const output = lines.join("\n");
writeFileSync(HEADERS, output);
const csp = output.match(/Content-Security-Policy:\s*(.+)/)?.[1] ?? "";
for (const hash of [...scriptHashes, ...styleHashes]) {
    if (!csp.includes(hash)) throw new Error(`dist CSP missing hash ${hash}`);
}

for (const name of readdirSync(join(DIST, "assets"))) {
    if (!name.endsWith(".js")) continue;
    const js = readFileSync(join(DIST, "assets", name), "utf8");
    if (/style=[^"\s>]/.test(js)) throw new Error(`${name} contains a static inline style attribute`);
}

console.log(`dist headers verified: ${pages.length} pages, ${scriptHashes.size} script hash, ${styleHashes.size} style hash`);
