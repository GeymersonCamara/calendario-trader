import { fromCents, toCents } from "@/lib/money";

export type Stake = {
  investedCents: number;
  joinedOn: string;
};

export type SharedDay = {
  date: string;
  amount: string;
  shareLabel: string;
};

export function formatShare(partCents: number, baseCents: number): string {
  if (partCents <= 0 || baseCents <= 0) return "0%";
  const percent = Math.round(((partCents * 100) / baseCents) * 100) / 100;
  const text = new Intl.NumberFormat("pt-BR", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(percent);
  return `${text}%`;
}

export function applyShare(amountCents: number, partCents: number, baseCents: number): number {
  if (partCents <= 0 || baseCents <= 0) return 0;
  const raw = (amountCents * partCents) / baseCents;
  return Math.sign(raw) * Math.round(Math.abs(raw));
}

export function currentParticipation(
  investedCents: number,
  balanceCents: number,
  totalInvestedCents: number,
) {
  const baseCents = balanceCents + totalInvestedCents;
  return { baseCents, shareLabel: formatShare(investedCents, baseCents) };
}

export function partnerStakeValue(days: { amount: string }[], investedCents: number) {
  const resultCents = days.reduce((sum, day) => sum + toCents(day.amount), 0);
  return { resultCents, currentCents: investedCents + resultCents };
}

export function buildPartnerDays(
  entries: { date: string; amount: string }[],
  initialCents: number,
  investedCents: number,
  joinedOn: string,
  stakes: Stake[],
): SharedDay[] {
  const sorted = [...entries].sort((left, right) => left.date.localeCompare(right.date));
  const days: SharedDay[] = [];

  for (const entry of sorted) {
    if (entry.date < joinedOn) continue;
    const balanceBefore = sorted.reduce((sum, item) => {
      if (item.date >= entry.date) return sum;
      return sum + toCents(item.amount);
    }, initialCents);
    const investedBefore = stakes.reduce((sum, stake) => {
      if (stake.joinedOn > entry.date) return sum;
      return sum + stake.investedCents;
    }, 0);
    const baseCents = balanceBefore + investedBefore;
    days.push({
      date: entry.date,
      amount: fromCents(applyShare(toCents(entry.amount), investedCents, baseCents)),
      shareLabel: formatShare(investedCents, baseCents),
    });
  }

  return days;
}
