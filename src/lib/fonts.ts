export type FontId = "1" | "2" | "3" | "4" | "5";
export type ColorName = "blue" | "orange" | "gold" | "yellow";

export interface FontSupport {
    colors: ColorName[];
    lowerCase: boolean;
    upperCase: boolean;
    numbers: number[];
    symbols: string[];
}

const SPECIAL_CHARACTERS: Record<string, string> = {
    "!": "Exclamation",
    "?": "Question",
    "'": "Apostrophe",
    "*": "Asterisk",
    "(": "Bracket-Left",
    "{": "Bracket-Left-2",
    "[": "Bracket-Left-3",
    ")": "Bracket-Right",
    "}": "Bracket-Right-2",
    "]": "Bracket-Right-3",
    "^": "Caret",
    ":": "Colon",
    "$": "Dollar",
    "=": "Equals",
    ">": "Greater-than",
    "-": "Hyphen",
    "∞": "Infinity",
    "<": "Less-than",
    "#": "Number",
    "%": "Percent",
    ".": "Period",
    "+": "Plus",
    '"': "Quotation",
    ";": "Semicolon",
    "/": "Slash",
    "~": "Tilde",
    "_": "Underscore",
    "|": "Vertical-bar",
    ",": "Comma",
    "&": "Ampersand",
    "♥": "Heart",
    "©": "Copyright",
    "⛶": "Square",
    "◀": "Left",
    "▲": "Up",
    "▶": "Right",
    "▼": "Down",
    "★": "Star",
    "⋆": "Mini-Star",
    "☞": "Hand",
    "¥": "Yen",
    "♪": "Musical-Note",
    "︷": "Up-Arrow",
    "✖": "Cross",
};

export const UNUSED_SYMBOLS: Partial<Record<FontId, Record<string, string>>> = {
    1: {
        "ȧ": "A-1",
        "ä": "A-2",
        "ā": "A-3",
        "á": "A-4",
        "à": "A-5",
        "â": "A-6",
        "ã": "A-7",
        "ė": "E-1",
        "ë": "E-2",
        "é": "E-3",
        "ê": "E-5",
        "í": "I-1",
        "ö": "O-1",
        "ō": "O-2",
        "ó": "O-3",
        "ô": "O-4",
        "õ": "O-5",
        "ü": "U-1",
        "ū": "U-2",
        "ú": "U-3",
    },
    2: {
        "ȧ": "A-1",
        "ä": "A-2",
        "á": "A-3",
        "ė": "E-1",
        "ë": "E-2",
        "é": "E-4",
        "ö": "O-1",
        "ü": "U-1",
        "ū": "U-2",
        "ú": "U-4",
        "Ⅰ": "One",
        "Ⅱ": "Two",
        "Ⅲ": "Three",
        "Ⅳ": "Four",
        "Ⅴ": "Five",
    },
};

export const SPACE_WIDTH = 25;
export const EMPTY_LINE_HEIGHT = 50;
export const LINE_SPACING = 15;
export const SAFE_LIMIT = 8192;
export const HARD_LIMIT = 16384;

export const FONT_SUPPORT: Record<FontId, FontSupport> = {
    1: {
        colors: ["blue", "orange", "gold"],
        lowerCase: true,
        upperCase: true,
        numbers: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9],
        symbols: [",", "*", "{", "}", "(", ")", "[", "]", "'", "^", ":", "$", "=", "!", ">", "-", "∞", "<", "#", "%", ".", "+", "&", "?", '"', ";", "/", "~", "_", "|", "¥", "⛶", "©", "♥", "▲", "▼", "◀", "▶", "⋆", "★", "☞", "✖"]
    },
    2: {
        colors: ["blue", "orange", "gold"],
        lowerCase: true,
        upperCase: true,
        numbers: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9],
        symbols: [",", "=", "︷", "!", "-", ".", "+", "&", "?", "/", "♪", "✖"]
    },
    3: {
        colors: ["blue", "orange"],
        lowerCase: true,
        upperCase: true,
        numbers: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9],
        symbols: ["'", "{", "}", "(", ")", "[", "]", ":", ",", "=", "!", ">", "-", "<", ".", "+", "&", "*", "^", "$", "#", "%", "~", "?", '"', ";", "/", "_", "|", "¥", "⛶", "©", "♥", "▲", "▼", "◀", "▶", "✖"]
    },
    4: {
        colors: ["blue", "orange", "yellow"],
        lowerCase: true,
        upperCase: true,
        numbers: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9],
        symbols: ["'", "*", "{", "}", "(", ")", "[", "]", ",", "^", ":", "$", "=", "!", ">", "-", "<", "#", "%", ".", "+", "&", "?", '"', ";", "/", "~", "_", "|", "¥", "⛶", "©", "♥", "▲", "▼", "◀", "▶", "✖"]
    },
    5: {
        colors: ["orange"],
        lowerCase: false,
        upperCase: true,
        numbers: [1, 2, 3, 4, 5, 6, 7, 8, 9],
        symbols: ["!", "?"]
    }
};

const pathTables = new Map<string, Map<string, string>>();
const supportedSets = new Map<FontId, Set<string>>();

function supportedChars(fontId: FontId): Set<string> {
    let set = supportedSets.get(fontId);
    if (set) return set;
    const support = FONT_SUPPORT[fontId];
    set = new Set<string>();
    if (support.lowerCase) for (let i = 97; i <= 122; i++) set.add(String.fromCharCode(i));
    if (support.upperCase) for (let i = 65; i <= 90; i++) set.add(String.fromCharCode(i));
    for (const n of support.numbers) set.add(String(n));
    for (const s of support.symbols) set.add(s);
    supportedSets.set(fontId, set);
    return set;
}

function pathTable(font: FontId, color: ColorName): Map<string, string> | null {
    const key = `${font}|${color}`;
    const cached = pathTables.get(key);
    if (cached) return cached;
    const support = FONT_SUPPORT[font];
    if (!support || !support.colors.includes(color)) return null;
    const base = `./assets/fonts/font-${font}/ms-${color}`;
    const table = new Map<string, string>();
    if (support.lowerCase) {
        for (let i = 97; i <= 122; i++) {
            const c = String.fromCharCode(i);
            table.set(c, `${base}/letters/lower-case/${c}.png`);
        }
    }
    if (support.upperCase) {
        for (let i = 65; i <= 90; i++) {
            const c = String.fromCharCode(i);
            table.set(c, `${base}/letters/upper-case/${c}.png`);
        }
    }
    for (const n of support.numbers) table.set(String(n), `${base}/numbers/${n}.png`);
    for (const symbol of support.symbols) {
        const name = SPECIAL_CHARACTERS[symbol];
        if (name) table.set(symbol, `${base}/symbols/${name}.png`);
    }
    pathTables.set(key, table);
    return table;
}

export function isCharSupported(fontId: FontId, char: string): boolean {
    return supportedChars(fontId).has(char);
}

export function getCharPath(font: FontId, color: ColorName, char: string): string | null {
    return pathTable(font, color)?.get(char) ?? null;
}

export function collectUnsupported(fontId: FontId, text: string): string[] {
    const support = supportedChars(fontId);
    const skipped: string[] = [];
    for (const line of text.split("\n")) {
        for (const c of line) {
            if (c === " " || /\s/.test(c)) continue;
            if (!support.has(c) && !skipped.includes(c)) skipped.push(c);
        }
    }
    return skipped;
}

export function getTextCharPaths(fontId: FontId, color: ColorName, text: string): string[] {
    const table = pathTable(fontId, color);
    if (!table) return [];
    const paths = new Set<string>();
    for (const line of text.split("\n")) {
        for (const c of line) {
            if (c === " " || /\s/.test(c)) continue;
            const path = table.get(c);
            if (path) paths.add(path);
        }
    }
    return [...paths];
}

export function getAssetsToPreload(fontId: FontId, color: ColorName): string[] {
    const support = FONT_SUPPORT[fontId];
    if (!support.colors.includes(color)) return [];

    const chars: string[] = [];
    if (support.lowerCase)
        for (let i = 97; i <= 122; i++) chars.push(String.fromCharCode(i));
    if (support.upperCase)
        for (let i = 65; i <= 90; i++) chars.push(String.fromCharCode(i));
    for (const n of support.numbers) chars.push(String(n));
    chars.push(...support.symbols);

    return chars.map((c) => getCharPath(fontId, color, c)).filter((p): p is string => p !== null);
}
