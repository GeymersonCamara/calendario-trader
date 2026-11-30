"use client";

import { useMemo, useState } from "react";
import { BalanceModal } from "@/components/balance-modal";
import { CalendarGrid } from "@/components/calendar-grid";
import { DayModal } from "@/components/day-modal";
import { Brand, PencilIcon } from "@/components/icons";
import { LogoutButton } from "@/components/logout-button";
import { MonthSummary } from "@/components/month-summary";
import { WeekGoal } from "@/components/week-goal";
import { TodayModal } from "@/components/today-modal";
import { buildYearPoints, YearChart } from "@/components/year-chart";
import { currentWeek, MONTHS_PT, shiftMonth } from "@/lib/dates";
import { formatBRL, formatBRLFromCents, toCents } from "@/lib/money";
import type { DashboardData } from "@/lib/types";

export function Dashboard({ email, initialBalance, today, entries }: DashboardData) {
  const [year, month] = today.split("-").map(Number);
  const [cursor, setCursor] = useState({ year, month: month - 1 });
  const [chartYear, setChartYear] = useState(year);
  const [skippedToday, setSkippedToday] = useState(false);
  const [editingDate, setEditingDate] = useState<string | null>(null);
  const [editingBalance, setEditingBalance] = useState(false);

  const entryMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const entry of entries) map.set(entry.date, entry.amount);
    return map;
  }, [entries]);

  const monthTotals = useMemo(() => {
    const totals = new Map<string, number>();
    for (const entry of entries) {
      const key = entry.date.slice(0, 7);
      totals.set(key, (totals.get(key) ?? 0) + toCents(entry.amount));
    }
    return totals;
  }, [entries]);

  const allEntriesCents = useMemo(
    () => entries.reduce((sum, entry) => sum + toCents(entry.amount), 0),
    [entries],
  );

  const currentMonthKey = today.slice(0, 7);
  const viewedKey = `${cursor.year}-${String(cursor.month + 1).padStart(2, "0")}`;
  const viewed = summarizeMonth(viewedKey, entryMap);
  const week = useMemo(() => currentWeek(today), [today]);
  const weekCents = useMemo(() => {
    let total = 0;
    for (const entry of entries) {
      if (entry.date >= week.start && entry.date <= week.end) total += toCents(entry.amount);
    }
    return total;
  }, [entries, week]);
  const initialCents = initialBalance === null ? null : toCents(initialBalance);
  const currentCents = initialCents === null ? null : initialCents + allEntriesCents;
  const needsBalance = initialBalance === null;
  const needsToday = !needsBalance && !entryMap.has(today) && !skippedToday;

  const years = useMemo(() => {
    const set = new Set<number>([chartYear, year]);
    for (const entry of entries) set.add(Number(entry.date.slice(0, 4)));
    return [...set].sort((left, right) => left - right);
  }, [chartYear, entries, year]);

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col px-3 py-5 sm:px-6 sm:py-8">
      <header className="flex flex-col gap-5">
        <div className="flex items-center justify-between gap-3">
          <Brand compact />
          <div className="flex items-center gap-2 sm:gap-3">
            <span className="hidden max-w-56 truncate text-sm text-muted sm:inline">{email}</span>
            <LogoutButton />
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          <article className="rounded-2xl border border-line bg-card p-4">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs tracking-wide text-muted uppercase">Saldo inicial</p>
              {initialBalance !== null ? (
                <button
                  type="button"
                  onClick={() => setEditingBalance(true)}
                  aria-label="Editar saldo da banca"
                  className="rounded-lg p-1.5 text-faint transition hover:bg-white/10 hover:text-ink"
                >
                  <PencilIcon />
                </button>
              ) : null}
            </div>
            <p className="mt-2 text-xl font-semibold tabular-nums text-ink">
              {initialBalance === null ? "Não informado" : formatBRL(initialBalance)}
            </p>
          </article>
          <article className="rounded-2xl border border-line bg-card p-4">
            <p className="text-xs tracking-wide text-muted uppercase">Saldo atual</p>
            <p className="mt-2 text-xl font-semibold tabular-nums text-ink">
              {currentCents === null ? "—" : formatBRLFromCents(currentCents)}
            </p>
            <p className="mt-1 text-xs text-faint">Banca inicial + todos os lançamentos</p>
          </article>
          <article className="rounded-2xl border border-line bg-card p-4">
            <p className="text-xs tracking-wide text-muted uppercase">
              Resultado de {MONTHS_PT[month - 1]}
            </p>
            <p
              className={`mt-2 text-xl font-semibold tabular-nums ${toneClass(monthTotals.get(currentMonthKey) ?? 0)}`}
            >
              {formatBRLFromCents(monthTotals.get(currentMonthKey) ?? 0)}
            </p>
            <p className="mt-1 text-xs text-faint">Mês atual, no fuso de São Paulo</p>
          </article>
        </div>
      </header>

      <div className="mt-6 grid items-start gap-4 xl:grid-cols-[minmax(0,1.45fr)_minmax(320px,0.9fr)]">
        <div className="space-y-4">
          <CalendarGrid
            year={cursor.year}
            month={cursor.month}
            today={today}
            entryMap={entryMap}
            onShift={(delta) => setCursor((current) => shiftMonth(current.year, current.month, delta))}
            onToday={() => setCursor({ year, month: month - 1 })}
            onEdit={setEditingDate}
          />
          <MonthSummary
            label={`${MONTHS_PT[cursor.month]} de ${cursor.year}`}
            totalCents={viewed.totalCents}
            positiveDays={viewed.positiveDays}
            negativeDays={viewed.negativeDays}
            zeroDays={viewed.zeroDays}
          />
        </div>
        <div className="space-y-4">
          <YearChart
            year={chartYear}
            years={years}
            points={buildYearPoints(chartYear, monthTotals)}
            onYearChange={setChartYear}
          />
          <WeekGoal weekStart={week.start} weekEnd={week.end} totalCents={weekCents} />
        </div>
      </div>

      <p className="mt-6 text-center text-xs text-faint sm:hidden">{email}</p>

      {needsBalance ? <BalanceModal mode="create" initialBalance={null} /> : null}
      {needsToday ? <TodayModal today={today} onSkip={() => setSkippedToday(true)} /> : null}
      {editingBalance && initialBalance !== null ? (
        <BalanceModal
          mode="edit"
          initialBalance={initialBalance}
          onClose={() => setEditingBalance(false)}
        />
      ) : null}
      {editingDate && !needsBalance && !needsToday ? (
        <DayModal
          date={editingDate}
          amount={entryMap.get(editingDate) ?? null}
          onClose={() => setEditingDate(null)}
        />
      ) : null}
    </div>
  );
}

function summarizeMonth(monthKey: string, entryMap: Map<string, string>) {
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

function toneClass(cents: number) {
  if (cents > 0) return "text-gain";
  if (cents < 0) return "text-loss";
  return "text-ink";
}
