function isLoopbackHost(hostname: string): boolean {
    const host = hostname.replace(/\.+$/, "").toLowerCase();
    if (host === "localhost" || host.endsWith(".localhost")) return true;
    if (host === "[::1]") return true;
    const ipv4 = /^127\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(host);
    return ipv4 !== null && ipv4.slice(1).every((part) => Number(part) <= 255);
}

const CLEAN_PAGES: Record<string, string> = {
    "/": "/index.html",
    "/examples": "/examples.html",
    "/supported": "/supported.html",
    "/license": "/license.html",
};

interface Env {
    ASSETS: {
        fetch(request: Request): Promise<Response>;
    };
}

export default {
    async fetch(request: Request, env: Env): Promise<Response> {
        const url = new URL(request.url);
        if (url.protocol === "http:" && !isLoopbackHost(url.hostname)) {
            url.protocol = "https:";
            url.port = "";
            url.username = "";
            url.password = "";
            return Response.redirect(url.href, 301);
        }
        const page = request.method === "GET" || request.method === "HEAD" ? CLEAN_PAGES[url.pathname] : undefined;
        if (page) {
            url.pathname = page;
            return env.ASSETS.fetch(new Request(url, { method: request.method, headers: request.headers }));
        }
        return env.ASSETS.fetch(request);
    },
};
