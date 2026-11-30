import { PencilIcon } from "@/components/icons";
import { goalPercent } from "@/lib/insights";
import { formatBRLFromCents } from "@/lib/money";

type GoalCardProps = {
  title: string;
  goalCents: number;
  totalCents: number;
  caption: string;
  comparison: string;
  onEdit?: () => void;
};

export function GoalCard({ title, goalCents, totalCents, caption, comparison, onEdit }: GoalCardProps) {
  const ratio = goalCents > 0 ? totalCents / goalCents : 0;
  const reached = ratio >= 1;
  const tone = totalCents > 0 ? "text-gain" : totalCents < 0 ? "text-loss" : "text-ink";
  const barWidth = Math.min(100, Math.max(0, ratio * 100));
  const percent = goalPercent(totalCents, goalCents);

  return (
    <section className="rounded-2xl border border-line bg-card p-5 sm:p-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-1">
            <p className="text-sm text-muted">{title}</p>
            {onEdit ? (
              <button
                type="button"
                onClick={onEdit}
                aria-label={`Editar ${title.toLowerCase()}`}
                className="rounded-lg p-1.5 text-faint transition hover:bg-white/10 hover:text-ink"
              >
                <PencilIcon />
              </button>
            ) : null}
          </div>
          <h2 className="mt-1 text-base font-medium text-ink">{formatBRLFromCents(goalCents)}</h2>
          <p className="mt-1 text-xs text-faint">{caption}</p>
        </div>
        <p className={`text-3xl font-semibold tracking-tight tabular-nums ${reached ? "text-gain" : tone}`}>
          {percent}
        </p>
      </div>

      <div
        className="mt-4 h-2 overflow-hidden rounded-full bg-canvas-2"
        role="meter"
        aria-label={`Progresso da ${title.toLowerCase()}`}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(Math.min(100, Math.max(0, ratio * 100)))}
        aria-valuetext={percent}
      >
        <div
          className={`h-full rounded-full transition-all ${reached || totalCents > 0 ? "bg-gain" : "bg-line"}`}
          style={{ width: `${barWidth}%` }}
        />
      </div>

      <p className="mt-3 text-sm text-muted">
        Resultado:{" "}
        <span className={`font-medium tabular-nums ${tone}`}>{formatBRLFromCents(totalCents)}</span>
      </p>
      <p className="mt-1 text-xs text-faint">{comparison}</p>
    </section>
  );
}
