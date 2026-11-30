import { formatShortDate } from "@/lib/dates";
import { formatBRLFromCents } from "@/lib/money";

export const WEEKLY_GOAL_CENTS = 650 * 100;

type WeekGoalProps = {
  weekStart: string;
  weekEnd: string;
  totalCents: number;
};

export function WeekGoal({ weekStart, weekEnd, totalCents }: WeekGoalProps) {
  const ratio = totalCents / WEEKLY_GOAL_CENTS;
  const reached = ratio >= 1;
  const tone = totalCents > 0 ? "text-gain" : totalCents < 0 ? "text-loss" : "text-ink";
  const barWidth = Math.min(100, Math.max(0, ratio * 100));
  const percent = new Intl.NumberFormat("pt-BR", {
    style: "percent",
    maximumFractionDigits: 1,
  }).format(ratio);

  return (
    <section className="rounded-2xl border border-line bg-card p-5 sm:p-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-sm text-muted">Meta semanal</p>
          <h2 className="mt-1 text-base font-medium text-ink">
            {formatBRLFromCents(WEEKLY_GOAL_CENTS)}
          </h2>
          <p className="mt-1 text-xs text-faint">
            {formatShortDate(weekStart)} – {formatShortDate(weekEnd)} · zera no próximo domingo
          </p>
        </div>
        <p className={`text-3xl font-semibold tracking-tight tabular-nums ${reached ? "text-gain" : tone}`}>
          {percent}
        </p>
      </div>

      <div
        className="mt-4 h-2 overflow-hidden rounded-full bg-canvas-2"
        role="meter"
        aria-label="Progresso da meta semanal"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(ratio * 100)}
        aria-valuetext={percent}
      >
        <div
          className={`h-full rounded-full transition-all ${reached || totalCents > 0 ? "bg-gain" : "bg-line"}`}
          style={{ width: `${barWidth}%` }}
        />
      </div>

      <p className="mt-3 text-sm text-muted">
        Resultado da semana:{" "}
        <span className={`font-medium tabular-nums ${tone}`}>{formatBRLFromCents(totalCents)}</span>
      </p>
    </section>
  );
}
