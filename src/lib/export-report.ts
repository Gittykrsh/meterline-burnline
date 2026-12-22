import { formatCurrency, formatPercent } from "./format";
import type { WorkloadSummary } from "./types";

/**
 * Neutralizes spreadsheet formula injection (CWE-1236) in exported CSV cells
 * starting with =, +, -, @, tab, or carriage return.
 */
export function csvEscape(value: string | number): string {
  let str = String(value);
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  if (/[",\n\r]/.test(str)) {
    str = `"${str.replaceAll('"', '""')}"`;
  }
  return str;
}

export function buildMarkdownSummary(summary: WorkloadSummary): string {
  const lines = [
    `## Burnline LLM Cost Audit (${summary.pricingCheckedDate})`,
    "",
    `- **Current spend:** ${formatCurrency(summary.currentMonthlyCost)}/mo`,
    `- **Optimised (self-serve):** ${formatCurrency(summary.optimizedMonthlyCost)}/mo`,
    `- **Optimised (incl. 20% Meterline):** ${formatCurrency(summary.meterlineMonthlyCost)}/mo`,
    `- **Potential savings:** **${formatCurrency(summary.totalMonthlySavings)}/mo** (${formatCurrency(summary.totalAnnualSavings)}/yr · ${formatPercent(summary.savingsPercent)} cut)`,
    "",
    "| Workload | Current | Recommended | Downgrade | Caching | Batch | Routing | Meterline -20% | Final/mo |",
    "| :--- | ---: | :--- | ---: | ---: | ---: | ---: | ---: | ---: |",
  ];

  for (const item of summary.lines) {
    lines.push(
      `| ${item.line.label.replaceAll("|", "\\|")} | ${item.currentModel.name} (${formatCurrency(item.currentMonthlyCost)}) | ${item.recommendedModel.name} | -${formatCurrency(item.levers.downgrade)} | -${formatCurrency(item.levers.caching)} | -${formatCurrency(item.levers.batch)} | -${formatCurrency(item.levers.routing)} | -${formatCurrency(item.levers.committedCapacity)} | ${formatCurrency(item.meterlineMonthlyCost)} |`,
    );
  }

  if (summary.appliedOptions) {
    lines.push(
      "",
      `_Assumptions: ${Math.round(summary.appliedOptions.cacheHitRate * 100)}% cache hit rate · DeepSeek ${summary.appliedOptions.deepseekOffPeak ? "off-peak (-50%)" : "peak (conservative)"} · ${summary.appliedOptions.routingMultiplier}x routing share._`,
    );
  }

  return lines.join("\n");
}

export function buildCsvExport(summary: WorkloadSummary): string {
  const header = [
    "workload",
    "task_type",
    "quality_requirement",
    "requests_per_month",
    "avg_input_tokens",
    "avg_output_tokens",
    "current_model",
    "current_monthly_usd",
    "recommended_model",
    "downgrade_savings_usd",
    "caching_savings_usd",
    "batch_savings_usd",
    "routing_savings_usd",
    "meterline_20pct_savings_usd",
    "self_serve_monthly_usd",
    "meterline_monthly_usd",
    "total_annual_savings_usd",
  ].join(",");

  const rows = summary.lines.map((r) =>
    [
      r.line.label,
      r.line.taskType,
      r.line.qualityRequirement,
      r.line.requestsPerMonth,
      r.line.avgInputTokens,
      r.line.avgOutputTokens,
      r.currentModel.name,
      r.currentMonthlyCost.toFixed(2),
      r.recommendedModel.name,
      r.levers.downgrade.toFixed(2),
      r.levers.caching.toFixed(2),
      r.levers.batch.toFixed(2),
      r.levers.routing.toFixed(2),
      r.levers.committedCapacity.toFixed(2),
      r.optimizedMonthlyCost.toFixed(2),
      r.meterlineMonthlyCost.toFixed(2),
      r.totalAnnualSavings.toFixed(2),
    ]
      .map(csvEscape)
      .join(","),
  );

  return [header, ...rows].join("\n") + "\n";
}
