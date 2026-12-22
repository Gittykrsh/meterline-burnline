import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

const MUTATING_METHODS = new Set(["POST", "PUT", "PATCH", "DELETE"]);
const JSON_BODY_METHODS = new Set(["POST", "PUT", "PATCH"]);

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (pathname.startsWith("/api/") && MUTATING_METHODS.has(request.method)) {
    // 1. Require JSON content-type on body-carrying API mutations (blocks form-encoded CSRF)
    if (JSON_BODY_METHODS.has(request.method)) {
      const contentType = request.headers.get("content-type") ?? "";
      if (!contentType.toLowerCase().includes("application/json")) {
        return NextResponse.json(
          { error: "Content-Type must be application/json." },
          { status: 415, headers: { "Cache-Control": "no-store" } },
        );
      }
    }

    // 2. Reject cross-origin browser requests (CSRF defense-in-depth)
    const origin = request.headers.get("origin");
    if (origin) {
      let originHost: string | null = null;
      try {
        originHost = new URL(origin).host;
      } catch {
        return NextResponse.json(
          { error: "Invalid Origin header." },
          { status: 403, headers: { "Cache-Control": "no-store" } },
        );
      }

      const requestHost =
        request.headers.get("x-forwarded-host")?.split(",")[0]?.trim() ||
        request.headers.get("host");

      if (requestHost && originHost !== requestHost) {
        return NextResponse.json(
          { error: "Cross-origin requests are not allowed." },
          { status: 403, headers: { "Cache-Control": "no-store" } },
        );
      }
    }
  }

  const response = NextResponse.next();
  response.headers.set("X-DNS-Prefetch-Control", "off");
  response.headers.set("X-Permitted-Cross-Domain-Policies", "none");
  if (!pathname.startsWith("/embed")) {
    response.headers.set("Cross-Origin-Opener-Policy", "same-origin");
  }
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|icon.svg).*)"],
};
