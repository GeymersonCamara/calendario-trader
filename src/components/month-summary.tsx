import { formatBRLFromCents } from "@/lib/money";

type MonthSummaryProps = {
  label: string;
  totalCents: number;
  positiveDays: number;
  negativeDays: number;
  zeroDays: number;
  streak: number;
  bestDay: string | null;
  average: string | null;
};

export function MonthSummary({
  label,
  totalCents,
  positiveDays,
  negativeDays,
  zeroDays,
  streak,
  bestDay,
  average,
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
      <dl className="mt-4 grid grid-cols-3 gap-2 border-t border-line pt-4">
        <div>
          <dt className="text-[11px] tracking-wide text-faint uppercase">Sequência</dt>
          <dd className="mt-1 text-sm font-medium text-ink">
            {streak} dia{streak === 1 ? "" : "s"}
          </dd>
        </div>
        <div>
          <dt className="text-[11px] tracking-wide text-faint uppercase">Melhor dia</dt>
          <dd className="mt-1 text-sm font-medium text-gain">{bestDay ?? "—"}</dd>
        </div>
        <div>
          <dt className="text-[11px] tracking-wide text-faint uppercase">Média</dt>
          <dd className="mt-1 text-sm font-medium text-ink">{average ?? "—"}</dd>
        </div>
      </dl>
    </section>
  );
}
