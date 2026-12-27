function readEnv(name: string): string {
  try {
    const env = (globalThis as { process?: { env?: Record<string, string | undefined> } }).process
      ?.env;
    return env?.[name] ?? "";
  } catch {
    return "";
  }
}

function normalizePath(raw: string | undefined): string {
  const p = (raw || "").trim();
  if (!p) return "";
  const withSlash = p.startsWith("/") ? p : `/${p}`;
  return withSlash.replace(/\/$/, "") || "/";
}

const STEALTH_HEADERS: Record<string, string> = {
  "X-Robots-Tag": "noindex, nofollow, noarchive",
  "Referrer-Policy": "no-referrer",
};

const INVITE_PATHS = new Set([
  "/convite",
  "/convite/",
  "/convite/lista",
  "/convite/enviar",
  "/rebecca",
  "/rebecca/",
  "/rebecca/lista",
  "/rebecca/enviar",
]);

export const config = {
  runtime: "nodejs",
};

export default function middleware(request: Request): Response | undefined {
  try {
    const secret = normalizePath(readEnv("SUPERADMIN_PATH"));
    const url = new URL(request.url);
    const { pathname } = url;

    if (pathname === "/sa.html") {
      return new Response("Not found", { status: 404, headers: STEALTH_HEADERS });
    }

    if (INVITE_PATHS.has(pathname)) {
      const target = new URL(request.url);
      target.pathname = "/rebecca.html";
      return new Response(null, {
        status: 200,
        headers: {
          "x-middleware-rewrite": target.toString(),
          "X-Robots-Tag": "noindex, nofollow",
        },
      });
    }

    if (secret && (pathname === secret || pathname.startsWith(`${secret}/`))) {
      const target = new URL(request.url);
      target.pathname = "/sa.html";
      const headers = new Headers(STEALTH_HEADERS);
      headers.set("x-middleware-rewrite", target.toString());
      return new Response(null, { status: 200, headers });
    }

    return undefined;
  } catch {
    return undefined;
  }
}
