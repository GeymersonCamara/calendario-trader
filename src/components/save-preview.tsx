import { goalPercent } from "@/lib/insights";
import { formatBRLFromCents, parseMoneyInput, toCents } from "@/lib/money";

export type SaveImpact = {
  inCurrentWeek: boolean;
  weekWithoutCents: number;
  weeklyGoalCents: number;
  balanceWithoutCents: number | null;
};

export function SavePreview({ draft, impact }: { draft: string; impact: SaveImpact }) {
  const parsed = parseMoneyInput(draft);
  if (!parsed) return null;
  const cents = toCents(parsed);
  const lines = [
    impact.inCurrentWeek
      ? `A semana ficaria em ${goalPercent(impact.weekWithoutCents + cents, impact.weeklyGoalCents)}.`
      : null,
    impact.balanceWithoutCents === null
      ? null
      : `O saldo ficaria em ${formatBRLFromCents(impact.balanceWithoutCents + cents)}.`,
  ].filter((line): line is string => line !== null);

  if (lines.length === 0) return null;

  return (
    <div className="rounded-xl border border-line bg-canvas-2 px-3 py-2 text-sm text-muted">
      {lines.map((line) => (
        <p key={line}>{line}</p>
      ))}
    </div>
  );
}
