import { readFileSync } from "fs";
import path from "path";
import { afterEach, describe, expect, it } from "vitest";
import {
  escapeHtml,
  readBoundedJson,
  resolveSafeSiteUrl,
  sanitizeHttpUrl,
} from "@/lib/security";
import { hashIdentifier } from "@/lib/guard";

describe("security hardening", () => {
  const origSiteUrl = process.env.NEXT_PUBLIC_SITE_URL;
  const origVercelUrl = process.env.VERCEL_URL;

  afterEach(() => {
    if (origSiteUrl === undefined) delete process.env.NEXT_PUBLIC_SITE_URL;
    else process.env.NEXT_PUBLIC_SITE_URL = origSiteUrl;
    if (origVercelUrl === undefined) delete process.env.VERCEL_URL;
    else process.env.VERCEL_URL = origVercelUrl;
  });

  it("1. escapes HTML special characters for safe email templates", () => {
    expect(escapeHtml(`<script>alert("x&'y")</script>`)).toBe(
      "&lt;script&gt;alert(&quot;x&amp;&#39;y&quot;)&lt;/script&gt;",
    );
  });

  it("2. blocks javascript: and data: URLs via sanitizeHttpUrl", () => {
    expect(
      sanitizeHttpUrl("javascript:alert(1)", "https://example.com"),
    ).toBe("https://example.com");
    expect(
      sanitizeHttpUrl("data:text/html,<script>", "https://example.com"),
    ).toBe("https://example.com");
    expect(
      sanitizeHttpUrl("https://burnline.app/r/abc", "https://example.com"),
    ).toBe("https://burnline.app/r/abc");
  });

  it("3. ignores spoofed external Origin headers in resolveSafeSiteUrl", () => {
    delete process.env.NEXT_PUBLIC_SITE_URL;
    delete process.env.VERCEL_URL;

    const spoofedReq = new Request("http://localhost:3000/api/reports", {
      headers: { origin: "https://evil-phishing.example" },
    });
    expect(resolveSafeSiteUrl(spoofedReq)).toBe("http://localhost:3000");

    process.env.NEXT_PUBLIC_SITE_URL = "https://burnline.vercel.app/";
    expect(resolveSafeSiteUrl(spoofedReq)).toBe("https://burnline.vercel.app");
  });

  it("4. rejects oversized JSON payloads with HTTP 413 even without Content-Length", async () => {
    const req = new Request("http://localhost:3000/api/intake", {
      method: "POST",
      body: JSON.stringify({ description: "x".repeat(10_000) }),
    });
    const res = await readBoundedJson(req, 8 * 1024);
    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.status).toBe(413);
    }
  });

  it("5. passes Gemini API key via x-goog-api-key header, never URL query string", () => {
    const intakeSource = readFileSync(
      path.join(process.cwd(), "src/app/api/intake/route.ts"),
      "utf8",
    );
    expect(intakeSource).toContain("x-goog-api-key");
    expect(intakeSource).not.toContain("?key=");
  });

  it("6. hashes emails deterministically for rate-limit keys without exposing plaintext", () => {
    const h1 = hashIdentifier("Founder@Example.com");
    const h2 = hashIdentifier("  founder@example.com ");
    expect(h1).toBe(h2);
    expect(h1).not.toContain("founder");
    expect(h1).toMatch(/^[0-9a-f]{8}$/);
  });

  it("7. middleware enforces JSON Content-Type and same-origin CSRF checks on mutating API calls", () => {
    const mwSource = readFileSync(
      path.join(process.cwd(), "src/middleware.ts"),
      "utf8",
    );
    expect(mwSource).toContain("application/json");
    expect(mwSource).toContain("originHost !== requestHost");
    expect(mwSource).toContain("Cross-Origin-Opener-Policy");
  });

  it("8. health endpoint exposes only booleans, never secret environment values", () => {
    const healthSource = readFileSync(
      path.join(process.cwd(), "src/app/api/health/route.ts"),
      "utf8",
    );
    expect(healthSource).toContain("Boolean(process.env.GEMINI_API_KEY)");
    expect(healthSource).toContain("Boolean(process.env.RESEND_API_KEY)");
    expect(healthSource).not.toMatch(/GEMINI_API_KEY\s*[,}]/);
  });
});
