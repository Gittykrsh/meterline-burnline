import type { Metadata } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains-mono",
  display: "swap",
});

const configuredSiteUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim().replace(/\/+$/, "");
const vercelSiteUrl = process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim()
  ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL.trim().replace(/\/+$/, "")}`
  : process.env.VERCEL_URL?.trim()
    ? `https://${process.env.VERCEL_URL.trim().replace(/\/+$/, "")}`
    : undefined;
const siteUrl =
  configuredSiteUrl && !configuredSiteUrl.includes("localhost")
    ? configuredSiteUrl
    : vercelSiteUrl ||
      configuredSiteUrl ||
      (process.env.NODE_ENV === "production"
        ? "https://meterline-burnline.vercel.app"
        : "http://localhost:3000");

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: "Burnline — Free LLM API Cost Optimizer by Meterline",
  description:
    "Stop paying flagship prices for every LLM call. Compare 19 models across 6 providers with transparent, deterministic math for caching, batching, and routing.",
  openGraph: {
    title: "Burnline — Free LLM API Cost Optimizer",
    description:
      "Describe your LLM workload in plain English and get an exact, source-cited breakdown of model downgrades, caching, batching, and routing savings.",
    type: "website",
    siteName: "Burnline by Meterline",
  },
  twitter: {
    card: "summary_large_image",
    title: "Burnline — Free LLM API Cost Optimizer",
    description:
      "Find out how much you're overpaying on OpenAI, Anthropic, Gemini, Mistral, DeepSeek, and Llama APIs.",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      className={`${inter.variable} ${jetbrainsMono.variable}`}
    >
      <body className="min-h-screen font-sans text-ink antialiased selection:bg-emerald-100 selection:text-emerald-900">
        {children}
      </body>
    </html>
  );
}
