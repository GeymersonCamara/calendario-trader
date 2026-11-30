import { shiftIsoDate } from "@/lib/dates";
import { formatBRLFromCents } from "@/lib/money";

export function comparePhrase(deltaCents: number, against: string, equalLabel = `Igual a ${against}`): string {
  if (deltaCents === 0) return equalLabel;
  const value = formatBRLFromCents(Math.abs(deltaCents));
  return deltaCents > 0 ? `${value} a mais que ${against}` : `${value} a menos que ${against}`;
}

export function goalPercent(totalCents: number, goalCents: number): string {
  if (goalCents <= 0) return "0%";
  return new Intl.NumberFormat("pt-BR", {
    style: "percent",
    maximumFractionDigits: 1,
  }).format(totalCents / goalCents);
}

export function recordingStreak(dates: Iterable<string>, today: string): number {
  const filled = new Set(dates);
  let cursor = filled.has(today) ? today : shiftIsoDate(today, -1);
  let count = 0;
  while (filled.has(cursor)) {
    count += 1;
    cursor = shiftIsoDate(cursor, -1);
  }
  return count;
}
