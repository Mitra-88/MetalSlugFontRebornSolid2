import { For, Show, createEffect, createSignal, onSettled } from "solid-js";
import type { JSX } from "@solidjs/web";
import { ArrowLeft, AutoAwesome, Check, GitHub, Help, Image, Info, Moon, Palette, Sun } from "./lib/icons.tsx";
import type { ColorName, FontId } from "./lib/fonts.ts";
import { drawColorIcon, paletteFor } from "./lib/palette.ts";

export const capitalize = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1);

export const COLOR_HEX: Record<ColorName, string> = {
    blue: "#4d8dff",
    orange: "#ff8c1a",
    gold: "#e8b93b",
    yellow: "#f5d33f",
};

export const PALETTES = [
    { id: "amber", label: "Amber Forge", dot: "#964e00" },
    { id: "verdant", label: "Verdant", dot: "#386a20" },
    { id: "azure", label: "Azure", dot: "#415f91" },
    { id: "violet", label: "Violet", dot: "#6750a4" },
    { id: "rose", label: "Rose", dot: "#96000a" },
    { id: "teal", label: "Teal", dot: "#009696" },
] as const;

const SCHEME_TINTS: Record<string, [string, string]> = {
    amber: ["#fff8f2", "#17120c"],
    verdant: ["#f8faf0", "#11140c"],
    azure: ["#f9f9ff", "#111318"],
    violet: ["#fef7ff", "#141218"],
    rose: ["#fff2f3", "#170c0d"],
    teal: ["#f2ffff", "#0c1717"],
};

function applyThemeColorMeta(theme: string): void {
    const palette = document.documentElement.dataset.palette ?? "amber";
    const tint = SCHEME_TINTS[palette]?.[theme === "light" ? 0 : 1];
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", tint ?? "");
}

type ThemeName = "light" | "dark";
type PaletteId = (typeof PALETTES)[number]["id"];
const THEME_KEY = "msfb-theme";
const PALETTE_KEY = "msfb-palette";

function mediaMatches(query: string): boolean {
    try {
        return typeof window.matchMedia === "function" && window.matchMedia(query).matches;
    } catch {
        return false;
    }
}

export function prefersReducedMotion(): boolean {
    return mediaMatches("(prefers-reduced-motion: reduce)");
}

function readStoredTheme(): ThemeName | null {
    try {
        const value = localStorage.getItem(THEME_KEY);
        return value === "light" || value === "dark" ? value : null;
    } catch {
        return null;
    }
}

function resolveTheme(): ThemeName {
    return readStoredTheme() ?? (mediaMatches("(prefers-color-scheme: light)") ? "light" : "dark");
}

function readStoredPalette(): PaletteId {
    try {
        const value = localStorage.getItem(PALETTE_KEY);
        return PALETTES.some((p) => p.id === value) ? (value as PaletteId) : "amber";
    } catch {
        return "amber";
    }
}

function applyThemeDocument(theme: ThemeName): void {
    document.documentElement.dataset.theme = theme;
    applyThemeColorMeta(theme);
}

function applyPaletteDocument(id: PaletteId): void {
    if (id === "amber") delete document.documentElement.dataset.palette;
    else document.documentElement.dataset.palette = id;
    applyThemeColorMeta(document.documentElement.dataset.theme === "light" ? "light" : "dark");
}

function withThemeTransition(apply: () => void): void {
    const reduced = prefersReducedMotion();
    const doc = document as Document & {
        startViewTransition?: (callback: () => void) => { ready: Promise<unknown>; finished: Promise<unknown>; updateCallbackDone: Promise<unknown> };
    };
    if (reduced || typeof doc.startViewTransition !== "function" || document.visibilityState !== "visible") {
        apply();
        return;
    }
    try {
        const transition = doc.startViewTransition(apply);
        transition.ready.catch(() => {});
        transition.finished.catch(() => {});
        transition.updateCallbackDone.catch(() => {});
    } catch {
        apply();
    }
}

export function ColorDot(props: { font: FontId; color: ColorName; size?: number }): JSX.Element {
    const px = () => props.size ?? 14;
    let canvas!: HTMLCanvasElement;

    createEffect(
        () => [props.font, props.color] as const,
        ([font, color]) => {
            let cancelled = false;
            paletteFor(font, color).then((palette) => {
                if (cancelled) return;
                drawColorIcon(canvas, palette, 2);
            });
            return () => {
                cancelled = true;
            };
        },
    );

    return (
        <span
            class="color-pie"
            style={{ width: `${px()}px`, height: `${px()}px`, "background-color": COLOR_HEX[props.color] }}
        >
            <canvas ref={canvas} width={px() * 2} height={px() * 2} />
        </span>
    );
}

export function ThemeToggle(): JSX.Element {
    const [theme, setTheme] = createSignal<ThemeName>(
        document.documentElement.dataset.theme === "light" ? "light" : "dark"
    );

    const sync = (): void => {
        const next = resolveTheme();
        applyThemeDocument(next);
        setTheme(next);
    };

    const toggle = (): void => {
        const next = theme() === "dark" ? "light" : "dark";
        withThemeTransition(() => {
            document.documentElement.dataset.theme = next;
            try {
                localStorage.setItem(THEME_KEY, next);
            } catch {}
            applyThemeColorMeta(next);
        });
        setTheme(next);
    };

    onSettled(() => {
        sync();
        const onChange = (e: MediaQueryListEvent): void => {
            if (readStoredTheme() !== null) return;
            const next: ThemeName = e.matches ? "light" : "dark";
            applyThemeDocument(next);
            setTheme(next);
        };
        const onStorage = (e: StorageEvent): void => {
            if (e.key === null || e.key === THEME_KEY) sync();
        };
        const onPageShow = (e: PageTransitionEvent): void => {
            if (e.persisted) sync();
        };
        window.addEventListener("storage", onStorage);
        window.addEventListener("pageshow", onPageShow);
        let scheme: MediaQueryList | null = null;
        try {
            scheme = typeof window.matchMedia === "function" ? window.matchMedia("(prefers-color-scheme: light)") : null;
        } catch {
            scheme = null;
        }
        const media = scheme;
        if (media) {
            if (typeof media.addEventListener === "function") media.addEventListener("change", onChange);
            else if (typeof media.addListener === "function") media.addListener(onChange);
        }
        return () => {
            window.removeEventListener("storage", onStorage);
            window.removeEventListener("pageshow", onPageShow);
            if (media) {
                if (typeof media.removeEventListener === "function") media.removeEventListener("change", onChange);
                else if (typeof media.removeListener === "function") media.removeListener(onChange);
            }
        };
    });

    return (
        <button type="button" class="icon-btn" onClick={toggle} aria-label={`Switch to ${theme() === "dark" ? "light" : "dark"} theme`}>
            <Show when={theme() === "dark"} fallback={<Moon size={20} />}>
                <Sun size={20} />
            </Show>
        </button>
    );
}

export function PaletteMenu(): JSX.Element {
    const [open, setOpen] = createSignal(false);
    let toggleBtn!: HTMLButtonElement;
    let root!: HTMLDivElement;
    const initial = document.documentElement.dataset.palette;
    const [current, setCurrent] = createSignal<PaletteId>(PALETTES.some((p) => p.id === initial) ? (initial as PaletteId) : "amber");

    const sync = (): void => {
        const next = readStoredPalette();
        applyPaletteDocument(next);
        setCurrent(next);
    };

    const pick = (id: PaletteId): void => {
        withThemeTransition(() => {
            applyPaletteDocument(id);
            try {
                localStorage.setItem(PALETTE_KEY, id);
            } catch {}
        });
        setCurrent(id);
        setOpen(false);
    };

    createEffect(
        () => open(),
        (isOpen) => {
            if (!isOpen) return;
            const onPointerDown = (e: PointerEvent): void => {
                if (!root.contains(e.target as Node)) setOpen(false);
            };
            const onKeyDown = (e: KeyboardEvent): void => {
                if (e.key !== "Escape") return;
                setOpen(false);
                toggleBtn.focus();
            };
            document.addEventListener("pointerdown", onPointerDown, true);
            document.addEventListener("keydown", onKeyDown);
            return () => {
                document.removeEventListener("pointerdown", onPointerDown, true);
                document.removeEventListener("keydown", onKeyDown);
            };
        },
    );

    onSettled(() => {
        sync();
        const onStorage = (e: StorageEvent): void => {
            if (e.key === null || e.key === PALETTE_KEY) sync();
        };
        const onPageShow = (e: PageTransitionEvent): void => {
            if (e.persisted) sync();
        };
        window.addEventListener("storage", onStorage);
        window.addEventListener("pageshow", onPageShow);
        return () => {
            window.removeEventListener("storage", onStorage);
            window.removeEventListener("pageshow", onPageShow);
        };
    });

    return (
        <div class="relative" ref={root}>
            <button
                ref={toggleBtn}
                type="button"
                class="icon-btn relative z-50"
                onClick={() => setOpen(!open())}
                aria-label="Choose color scheme"
                aria-haspopup="menu"
                aria-expanded={open() ? "true" : "false"}
            >
                <Palette size={20} />
            </button>
            <Show when={open()}>
                <div
                    class="menu-in absolute right-0 top-12 z-50 w-48 origin-top-right rounded-xl bg-surface-container p-2 shadow-e2"
                    role="menu"
                >
                    <For each={PALETTES}>
                        {(p) => (
                            <button
                                type="button"
                                role="menuitemradio"
                                aria-checked={current() === p.id ? "true" : "false"}
                                class="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-body-m text-on-surface transition-colors duration-150 hover:bg-on-surface/10"
                                onClick={() => pick(p.id)}
                            >
                                <span class="color-dot" style={{ background: p.dot }} />
                                {p.label}
                                <Show when={current() === p.id}>
                                    <Check size={16} class="ml-auto text-on-surface-variant" />
                                </Show>
                            </button>
                        )}
                    </For>
                </div>
            </Show>
        </div>
    );
}

export function navPage(pathname: string): string {
    let path = pathname;
    try {
        path = decodeURIComponent(path);
    } catch {}
    const trimmed = path.replace(/\/+$/, "");
    const segment = trimmed.split("/").pop()?.replace(/\.html$/i, "") ?? "";
    return segment === "" || segment === "index" ? "index" : segment;
}

export function BottomNav(): JSX.Element {
    const page = navPage(window.location.pathname);
    const items = [
        { href: "./index.html", label: "Generator", key: "index" },
        { href: "./examples.html", label: "Examples", key: "examples" },
        { href: "./supported.html", label: "Supported", key: "supported" },
    ];
    const isActive = (key: string): boolean => key === page;
    return (
        <nav class="m3-nav-bar" aria-label="Primary">
            <For each={items}>
                {(item) => (
                    <a
                        href={item.href}
                        class="m3-nav-item"
                        aria-current={isActive(item.key) ? "page" : undefined}
                    >
                        <span class="nav-pill">{item.label}</span>
                    </a>
                )}
            </For>
        </nav>
    );
}

export function AppBar(props: { back?: boolean | undefined; actions?: JSX.Element | undefined }): JSX.Element {
    return (
        <header class="app-bar">
            <div class="mx-auto flex h-16 w-full max-w-6xl items-center gap-3 px-4 sm:px-6">
                <Show when={props.back} fallback={<img src="/assets/icons/Raubtier.webp" alt="" class="size-9 shrink-0 select-none object-contain" />}>
                    <a href="./index.html" class="icon-btn -ml-2 shrink-0" aria-label="Back to generator">
                        <ArrowLeft size={20} />
                    </a>
                </Show>
                <a href="./index.html" class="min-w-0 truncate text-title-l text-on-surface no-underline outline-offset-4">
                    Metal Slug Font <span class="text-primary">Reborn</span>
                </a>
                <div class="ml-auto flex shrink-0 items-center gap-1">{props.actions}</div>
            </div>
        </header>
    );
}

export interface FooterLink {
    href: string;
    label: string;
    icon?: "autoAwesome" | "image" | "help" | "github" | "info" | undefined;
}

function FooterIcon(props: { icon: "autoAwesome" | "image" | "help" | "github" | "info" }): JSX.Element {
    return (
        <span class="inline-flex align-middle">
            {props.icon === "autoAwesome" && <AutoAwesome size={16} />}
            {props.icon === "image" && <Image size={16} />}
            {props.icon === "help" && <Help size={16} />}
            {props.icon === "github" && <GitHub size={16} />}
            {props.icon === "info" && <Info size={16} />}
        </span>
    );
}

export function Page(props: { back?: boolean | undefined; actions?: JSX.Element | undefined; links?: FooterLink[] | undefined; children?: JSX.Element | undefined }): JSX.Element {
    return (
        <div class="flex min-h-dvh flex-col">
            <AppBar back={props.back} actions={props.actions} />
            <main class="mx-auto w-full max-w-6xl flex-1 px-4 pb-24 pt-6 sm:px-6 sm:pb-16 sm:pt-8">{props.children}</main>
            <footer class="mx-auto w-full max-w-6xl px-4 pb-28 sm:px-6 sm:pb-10">
                <Show when={props.links}>
                    <div class="flex flex-wrap items-center justify-center gap-1 border-t border-outline-variant pt-6 text-body-m text-on-surface-variant">
                        <For each={props.links}>
                            {(link, i) => (
                                <>
                                    <Show when={i() > 0}>
                                        <span class="px-1 opacity-50">·</span>
                                    </Show>
                                    <a href={link.href} class="footer-link inline-flex items-center gap-1.5" target={link.href.startsWith("https://") ? "_blank" : undefined} rel={link.href.startsWith("https://") ? "noopener noreferrer" : undefined}>
                                        <Show when={link.icon}>
                                            <FooterIcon icon={link.icon!} />
                                        </Show>
                                        {link.label}
                                    </a>
                                </>
                            )}
                        </For>
                    </div>
                </Show>
                <p class="mt-3 text-center text-body-s text-on-surface-variant">
                    Fan-made tool for the Metal Slug font sprites. Not affiliated with or endorsed by SNK. Metal Slug and its assets belong to SNK Corporation.
                </p>
                <p class="mt-2 text-center text-body-s text-on-surface-variant">
                    No cookies, no analytics, no uploads. Everything runs in your browser.{" "}
                    <a href="./license.html#privacy" class="font-medium underline underline-offset-2">Privacy details</a>
                </p>
            </footer>
            <BottomNav />
        </div>
    );
}
