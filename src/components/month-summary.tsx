import { formatBRLFromCents } from "@/lib/money";

type MonthSummaryProps = {
  label: string;
  totalCents: number;
  positiveDays: number;
  negativeDays: number;
  zeroDays: number;
};

export function MonthSummary({
  label,
  totalCents,
  positiveDays,
  negativeDays,
  zeroDays,
}: MonthSummaryProps) {
  const tone = totalCents > 0 ? "text-gain" : totalCents < 0 ? "text-loss" : "text-ink";

  return (
    <section className="rounded-2xl border border-line bg-card p-5 sm:p-6">
      <p className="text-sm text-muted">Total do mês</p>
      <h2 className="mt-1 text-base font-medium text-ink">{label}</h2>
      <p className={`mt-3 text-3xl font-semibold tracking-tight tabular-nums ${tone}`}>
        {formatBRLFromCents(totalCents)}
      </p>
      <p className="mt-3 text-sm text-muted">
        <span className="text-gain">{positiveDays} positivo{positiveDays === 1 ? "" : "s"}</span>
        {" · "}
        <span className="text-loss">{negativeDays} negativo{negativeDays === 1 ? "" : "s"}</span>
        {zeroDays > 0 ? ` · ${zeroDays} zerado${zeroDays === 1 ? "" : "s"}` : ""}
      </p>
    </section>
  );
}
