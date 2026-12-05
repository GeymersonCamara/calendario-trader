"use client";

import { useMemo, useState } from "react";
import { CalendarGrid } from "@/components/calendar-grid";
import { Brand } from "@/components/icons";
import { LogoutButton } from "@/components/logout-button";
import { MonthSummary } from "@/components/month-summary";
import { formatShortDate, MONTHS_PT, shiftMonth } from "@/lib/dates";
import { recordingStreak } from "@/lib/insights";
import { formatBRL, formatBRLFromCents, toCents } from "@/lib/money";
import type { PartnerViewData } from "@/lib/types";

export function PartnerDashboard({
  email,
  displayName,
  name,
  investedAmount,
  shareLabel,
  baseLabel,
  today,
  days,
}: PartnerViewData) {
  const routerYear = Number(today.slice(0, 4));
  const routerMonth = Number(today.slice(5, 7)) - 1;
  const [cursor, setCursor] = useState({ year: routerYear, month: routerMonth });
  const viewedKey = `${cursor.year}-${String(cursor.month + 1).padStart(2, "0")}`;

  const entryMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const day of days) map.set(day.date, day.amount);
    return map;
  }, [days]);

  const notes = useMemo(() => {
    const map = new Map<string, string>();
    for (const day of days) map.set(day.date, day.shareLabel);
    return map;
  }, [days]);

  const viewed = summarize(viewedKey, entryMap);
  const highlights = monthHighlights(viewedKey, entryMap);
  const streak = recordingStreak(
    days.map((day) => day.date),
    today,
  );
  const totalCents = days.reduce((sum, day) => sum + toCents(day.amount), 0);

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col px-3 py-5 sm:px-6 sm:py-8">
      <header className="flex flex-col gap-5">
        <div className="flex items-center justify-between gap-3">
          <Brand compact />
          <div className="flex items-center gap-2 sm:gap-3">
            <span className="hidden max-w-56 truncate text-sm text-muted sm:inline" title={email}>
              {displayName ?? email}
            </span>
            <LogoutButton />
          </div>
        </div>
        <div>
          <p className="text-xs tracking-wide text-muted uppercase">Parceiro</p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-ink">{displayName ?? name}</h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-muted">
            Cada dia mostra a sua parte do resultado. A porcentagem é o seu investimento dividido pelo saldo
            atual de antes daquele dia, somado aos investimentos.
          </p>
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          <article className="rounded-2xl border border-line bg-card p-4">
            <p className="text-xs tracking-wide text-muted uppercase">Valor investido</p>
            <p className="mt-2 text-xl font-semibold tabular-nums text-ink">{formatBRL(investedAmount)}</p>
          </article>
          <article className="rounded-2xl border border-line bg-card p-4">
            <p className="text-xs tracking-wide text-muted uppercase">Participação atual</p>
            <p className="mt-2 text-xl font-semibold tabular-nums text-gold">{shareLabel}</p>
            <p className="mt-1 text-xs text-faint">
              {baseLabel ? `${shareLabel} de ${baseLabel} · vale para o próximo resultado` : "A banca ainda não tem saldo"}
            </p>
          </article>
          <article className="rounded-2xl border border-line bg-card p-4">
            <p className="text-xs tracking-wide text-muted uppercase">Seu resultado</p>
            <p className={`mt-2 text-xl font-semibold tabular-nums ${toneClass(totalCents)}`}>
              {formatBRLFromCents(totalCents)}
            </p>
            <p className="mt-1 text-xs text-faint">Soma da sua parte em todos os dias</p>
          </article>
        </div>
      </header>

      <div className="mt-6 grid items-start gap-4 xl:grid-cols-[minmax(0,1.45fr)_minmax(320px,0.9fr)]">
        <CalendarGrid
          year={cursor.year}
          month={cursor.month}
          today={today}
          entryMap={entryMap}
          notes={notes}
          readOnly
          onShift={(delta) => setCursor((current) => shiftMonth(current.year, current.month, delta))}
          onToday={() => setCursor({ year: routerYear, month: routerMonth })}
          onEdit={() => undefined}
        />
        <MonthSummary
          label={`${MONTHS_PT[cursor.month]} de ${cursor.year}`}
          totalCents={viewed.totalCents}
          positiveDays={viewed.positiveDays}
          negativeDays={viewed.negativeDays}
          zeroDays={viewed.zeroDays}
          streak={streak}
          bestDay={highlights.bestDay}
          average={highlights.average}
        />
      </div>
      <p className="mt-6 text-center text-xs text-faint sm:hidden">{displayName ?? email}</p>
    </div>
  );
}

function summarize(monthKey: string, entryMap: Map<string, string>) {
  let totalCents = 0;
  let positiveDays = 0;
  let negativeDays = 0;
  let zeroDays = 0;
  for (const [date, amount] of entryMap) {
    if (!date.startsWith(monthKey)) continue;
    const cents = toCents(amount);
    totalCents += cents;
    if (cents > 0) positiveDays += 1;
    else if (cents < 0) negativeDays += 1;
    else zeroDays += 1;
  }
  return { totalCents, positiveDays, negativeDays, zeroDays };
}

function monthHighlights(monthKey: string, entryMap: Map<string, string>) {
  let count = 0;
  let total = 0;
  let best: { cents: number; date: string } | null = null;
  for (const [date, amount] of entryMap) {
    if (!date.startsWith(monthKey)) continue;
    const cents = toCents(amount);
    count += 1;
    total += cents;
    if (!best || cents > best.cents) best = { cents, date };
  }
  return {
    bestDay: best ? `${formatBRLFromCents(best.cents)} · ${formatShortDate(best.date)}` : null,
    average: count > 0 ? formatBRLFromCents(Math.round(total / count)) : null,
  };
}

function toneClass(cents: number) {
  if (cents > 0) return "text-gain";
  if (cents < 0) return "text-loss";
  return "text-ink";
}
