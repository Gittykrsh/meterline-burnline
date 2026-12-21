export function formatCurrency(amount: number, decimals?: number): string {
  const abs = Math.abs(amount);
  const digits =
    decimals !== undefined ? decimals : abs >= 100 || abs === 0 ? 0 : 2;
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(amount);
}

export function formatCompactNumber(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(n % 1_000_000 === 0 ? 0 : 1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(n % 1_000 === 0 ? 0 : 1)}K`;
  return String(Math.round(n));
}

export function formatPercent(n: number): string {
  if (!Number.isFinite(n)) return "0%";
  return `${Math.round(n)}%`;
}

export function formatSpendBandLabel(band?: string): string {
  switch (band) {
    case "under_500":
      return "Under $500/mo";
    case "500_to_2k":
      return "$500 – $2,000/mo";
    case "2k_to_10k":
      return "$2,000 – $10,000/mo";
    case "10k_to_50k":
      return "$10,000 – $50,000/mo";
    case "over_50k":
      return "$50,000+/mo";
    default:
      return "Not specified";
  }
}
