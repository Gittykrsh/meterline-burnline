import type { Metadata } from "next";
import { EmbedCalculator } from "@/components/EmbedCalculator";

export const metadata: Metadata = {
  title: "Burnline Embeddable Calculator",
  robots: { index: false, follow: false },
};

interface EmbedPageProps {
  searchParams: Promise<{
    model?: string;
    requests?: string;
    in?: string;
    out?: string;
  }>;
}

export default async function EmbedPage({ searchParams }: EmbedPageProps) {
  const params = await searchParams;
  const parsePos = (raw: string | undefined, fallback: number) => {
    const n = Number(raw);
    return Number.isFinite(n) && n > 0 ? Math.round(n) : fallback;
  };

  return (
    <div className="min-h-screen bg-transparent p-3">
      <EmbedCalculator
        initialModelId={params.model ?? "gpt-6.3-astra"}
        initialRequests={parsePos(params.requests, 40_000)}
        initialInputTokens={parsePos(params.in, 2_800)}
        initialOutputTokens={parsePos(params.out, 450)}
      />
    </div>
  );
}
