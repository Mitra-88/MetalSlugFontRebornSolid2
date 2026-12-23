import { createSignal, For, onSettled, Show } from "solid-js";
import type { JSX } from "@solidjs/web";
import { ThemeToggle } from "../Page.tsx";
import { Page } from "../Page.tsx";
import { Info } from "../lib/icons.tsx";

function parseLicense(text: string): { heading: string; body: string[] }[] {
    const blocks: { heading: string; body: string[] }[] = [];
    let current: { heading: string; body: string[] } | null = null;
    for (const raw of text.split("\n")) {
        const line = raw.replace(/\s+$/, "");
        const trimmed = line.trim();
        if (/^(GNU GENERAL PUBLIC LICENSE|Preamble|TERMS AND CONDITIONS|How to Apply These Terms|END OF TERMS|Version \d)/.test(trimmed) && trimmed.length > 0) {
            current = { heading: trimmed, body: [] };
            blocks.push(current);
            continue;
        }
        if (current) current.body.push(line);
        else {
            current = { heading: "", body: [line] };
            blocks.push(current);
        }
    }
    return blocks;
}

export default function License(): JSX.Element {
    const [licenseText, setLicenseText] = createSignal("");
    const [loadError, setLoadError] = createSignal(false);
    const [loading, setLoading] = createSignal(true);

    function loadLicense(): void {
        setLoading(true);
        setLoadError(false);
        fetch("./assets/license.txt")
            .then((r) => {
                if (!r.ok) throw new Error(`HTTP ${r.status}`);
                return r.text();
            })
            .then((t) => {
                if (!t.trim()) throw new Error("empty");
                setLicenseText(t);
            })
            .catch(() => {
                setLicenseText("");
                setLoadError(true);
            })
            .finally(() => setLoading(false));
    }

    onSettled(() => {
        loadLicense();
        if (window.location.hash === "#privacy") {
            requestAnimationFrame(() => document.getElementById("privacy")?.scrollIntoView());
        }
    });

    return (
        <Page
            back
            actions={<ThemeToggle />}
            links={[
                { href: "./index.html", label: "Generator", icon: "autoAwesome" },
                { href: "./examples.html", label: "Browse examples", icon: "image" },
                { href: "./supported.html", label: "Supported characters", icon: "help" },
            ]}
        >
            <header class="rise-in mx-auto mb-6 max-w-2xl text-center">
                <h1 class="text-display-s">License</h1>
                <p class="mx-auto mt-2 text-body-l text-on-surface-variant">Licensed under GNU General Public License v3.</p>
            </header>

            <section class="rise-in card mx-auto mb-4 max-w-2xl p-5 sm:p-6">
                <div class="flex items-center gap-2">
                    <Info size={18} />
                    <h2 class="text-title-m">Fan project notice</h2>
                    <span class="chip-static ml-auto">Not affiliated</span>
                </div>
                <p class="mt-3 text-body-m leading-relaxed text-on-surface-variant">
                    I do not own any of the Metal Slug assets, nor is this project affiliated with or endorsed by SNK. This is simply a passion project made by a fan, for other fans who need to generate this text as much as I did! All rights to the original characters, fonts, and assets belong to SNK.
                </p>
                <p class="mt-3 text-body-s leading-relaxed text-on-surface-variant">
                    Everything runs in your browser. There are no analytics, no cookies, and no upload, so the text you type never leaves your device. Preferences are stored only in localStorage on this device.
                </p>
            </section>

            <section id="privacy" class="rise-in card mx-auto mb-4 max-w-2xl p-5 sm:p-6">
                <div class="flex items-center gap-2">
                    <Info size={18} />
                    <h2 class="text-title-m">Privacy</h2>
                    <span class="chip-static ml-auto">Local only</span>
                </div>
                <p class="mt-3 text-body-m leading-relaxed text-on-surface-variant">
                    Metal Slug Font Reborn is a static, client-side tool. There are no accounts, cookies, analytics, tracking pixels, ads, or third-party scripts. Your text is never uploaded or transmitted.
                </p>
                <ul class="mt-3 list-disc space-y-1 pl-5 text-body-s leading-relaxed text-on-surface-variant">
                    <li>Network requests are limited to loading this site's own static files from the same origin: HTML, CSS, JavaScript, sprites, icons, the manifest, and license text.</li>
                    <li>
                        Preferences are stored only in this browser's localStorage: <span class="mono">msfb-theme</span> (light or dark), <span class="mono">msfb-palette</span> (color scheme), <span class="mono">msfb-settings</span> (font, color, scale), and <span class="mono">msfb-perf</span> (desktop timing panel state). They are never sent anywhere and are removed when you clear site data.
                    </li>
                    <li>External links open only when you click them. Outgoing links use no referrer, and this site sends no referrer.</li>
                    <li>This site is served as static assets on Cloudflare Workers. Like any web host, Cloudflare processes standard request metadata needed to deliver the files. This project has no server-side database, analytics, or application logging.</li>
                </ul>
                <p class="mt-3 text-body-s leading-relaxed text-on-surface-variant">
                    You can verify this in the public source: the app is static HTML, CSS, and JavaScript, and its Content-Security-Policy restricts all network access to the same origin.
                </p>
            </section>

            <Show when={loading()}>
                <div class="rise-in card mx-auto max-w-2xl p-5 text-center text-body-m text-on-surface-variant" role="status">
                    Loading license text...
                </div>
            </Show>
            <Show when={!loading() && licenseText()}>{(text) => <LicenseBody text={text()} />}</Show>
            <Show when={!loading() && loadError()}>
                <div class="error-box mx-auto max-w-2xl" role="alert">
                    The license text did not load. It is also in the LICENSE file at the root of the repository.{" "}
                    <button
                        type="button"
                        class="cursor-pointer border-none bg-transparent p-0 font-semibold text-inherit underline underline-offset-2"
                        onClick={loadLicense}
                    >
                        Try again
                    </button>
                </div>
            </Show>
        </Page>
    );
}

function LicenseBody(props: { text: string }): JSX.Element {
    const blocks = parseLicense(props.text);
    return (
        <section class="rise-in card mx-auto max-w-4xl overflow-hidden">
            <div class="flex items-center gap-2 border-b border-outline-variant bg-surface-container px-5 py-3">
                <Info size={18} />
                <h2 class="text-title-m">GNU General Public License v3</h2>
                <span class="chip-static ml-auto">GPL-3.0-only</span>
            </div>
            <div class="max-h-[70vh] overflow-y-auto p-5 sm:p-8">
                <For each={blocks}>
                    {(block) => (
                        <div class="mx-auto mb-6 max-w-2xl text-center last:mb-0">
                            <Show when={block.heading}>
                                <h3 class="text-body-m font-semibold text-on-surface">{block.heading}</h3>
                            </Show>
                            <pre class="mt-2 whitespace-pre-wrap break-words text-center font-mono text-[0.8rem] leading-relaxed text-on-surface-variant [overflow-wrap:anywhere]">{block.body.join("\n")}</pre>
                        </div>
                    )}
                </For>
            </div>
        </section>
    );
}
