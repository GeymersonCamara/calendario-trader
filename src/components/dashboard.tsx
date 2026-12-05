"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { deleteEntry, saveEntry, saveGoal, saveInitialBalance } from "@/app/actions/trading";
import { BalanceModal } from "@/components/balance-modal";
import { PartnersPanel } from "@/components/partners-panel";
import { CalendarGrid } from "@/components/calendar-grid";
import { DayModal } from "@/components/day-modal";
import { GoalCard } from "@/components/goal-card";
import { GoalModal } from "@/components/goal-modal";
import { Brand, EyeIcon, EyeOffIcon, PencilIcon } from "@/components/icons";
import { LogoutButton } from "@/components/logout-button";
import { MonthSummary } from "@/components/month-summary";
import type { SaveImpact } from "@/components/save-preview";
import { TodayModal } from "@/components/today-modal";
import { Toast } from "@/components/toast";
import { buildYearPoints, YearChart } from "@/components/year-chart";
import { currentWeek, formatShortDate, MONTHS_PT, previousWeek, shiftMonth, shiftMonthKey, tradingWeeksInMonth } from "@/lib/dates";
import { comparePhrase, recordingStreak } from "@/lib/insights";
import { formatBRL, formatBRLFromCents, fromCents, toCents } from "@/lib/money";
import type { ActionResult, DashboardData, EntryDTO, MonthGoalDTO } from "@/lib/types";

export function Dashboard({
  email,
  displayName,
  initialBalance,
  weeklyGoal,
  today,
  entries,
  monthGoals,
  isAdmin,
  partners,
  embedded = false,
}: DashboardData & { embedded?: boolean }) {
  const router = useRouter();
  const [year, month] = today.split("-").map(Number);
  const [cursor, setCursor] = useState({ year, month: month - 1 });
  const [chartYear, setChartYear] = useState(year);
  const [skippedToday, setSkippedToday] = useState(false);
  const [editingDate, setEditingDate] = useState<string | null>(null);
  const [editingBalance, setEditingBalance] = useState(false);
  const [editingGoal, setEditingGoal] = useState<"weekly" | "monthly" | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [entryOverride, setEntryOverride] = useState<{ source: EntryDTO[]; rows: EntryDTO[] } | null>(null);
  const [balanceOverride, setBalanceOverride] = useState<{ source: string | null; value: string | null } | null>(
    null,
  );
  const [weeklyOverride, setWeeklyOverride] = useState<{ source: string; value: string } | null>(null);
  const [monthGoalOverride, setMonthGoalOverride] = useState<{
    source: MonthGoalDTO[];
    rows: MonthGoalDTO[];
  } | null>(null);
  const [tab, setTab] = useState<"calendario" | "parceiros">("calendario");
  const [hiddenAmounts, setHiddenAmounts] = useState<HiddenAmounts>({
    initial: false,
    current: false,
    month: false,
  });

  const rows = entryOverride?.source === entries ? entryOverride.rows : entries;
  const balance = balanceOverride?.source === initialBalance ? balanceOverride.value : initialBalance;
  const weekly = weeklyOverride?.source === weeklyGoal ? weeklyOverride.value : weeklyGoal;
  const goalRows = monthGoalOverride?.source === monthGoals ? monthGoalOverride.rows : monthGoals;

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 3600);
    return () => window.clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    setHiddenAmounts(readHiddenAmounts());
  }, []);

  function toggleAmount(key: keyof HiddenAmounts) {
    setHiddenAmounts((current) => {
      const next = { ...current, [key]: !current[key] };
      localStorage.setItem(HIDDEN_AMOUNTS_KEY, JSON.stringify(next));
      return next;
    });
  }

  const entryMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const entry of rows) map.set(entry.date, entry.amount);
    return map;
  }, [rows]);

  const monthTotals = useMemo(() => {
    const totals = new Map<string, number>();
    for (const entry of rows) {
      const key = entry.date.slice(0, 7);
      totals.set(key, (totals.get(key) ?? 0) + toCents(entry.amount));
    }
    return totals;
  }, [rows]);

  const allEntriesCents = useMemo(
    () => rows.reduce((sum, entry) => sum + toCents(entry.amount), 0),
    [rows],
  );

  const currentMonthKey = today.slice(0, 7);
  const viewedKey = `${cursor.year}-${String(cursor.month + 1).padStart(2, "0")}`;
  const viewed = summarizeMonth(viewedKey, entryMap);
  const previousKey = shiftMonthKey(viewedKey, -1);
  const previousMonthName = MONTHS_PT[Number(previousKey.slice(5, 7)) - 1].toLocaleLowerCase("pt-BR");
  const monthComparison = comparePhrase(
    viewed.totalCents - (monthTotals.get(previousKey) ?? 0),
    previousMonthName,
  );
  const week = useMemo(() => currentWeek(today), [today]);
  const priorWeek = useMemo(() => previousWeek(today), [today]);
  const weekCents = useMemo(() => sumBetween(rows, week.start, week.end), [rows, week]);
  const priorWeekCents = useMemo(
    () => sumBetween(rows, priorWeek.start, priorWeek.end),
    [rows, priorWeek],
  );
  const initialCents = balance === null ? null : toCents(balance);
  const currentCents = initialCents === null ? null : initialCents + allEntriesCents;
  const weeklyGoalCents = toCents(weekly);
  const weeksInViewedMonth = tradingWeeksInMonth(cursor.year, cursor.month);
  const customMonthGoal = goalRows.find((goal) => goal.month === viewedKey)?.amount ?? null;
  const monthlyGoalCents =
    customMonthGoal === null ? weeklyGoalCents * weeksInViewedMonth : toCents(customMonthGoal);
  const needsBalance = balance === null;
  const needsToday = !needsBalance && !entryMap.has(today) && !skippedToday;
  const highlights = monthHighlights(viewedKey, entryMap);
  const streak = recordingStreak(entryMap.keys(), today);
  const isCurrentMonth = viewedKey === currentMonthKey;

  const years = useMemo(() => {
    const set = new Set<number>([chartYear, year]);
    for (const entry of rows) set.add(Number(entry.date.slice(0, 4)));
    return [...set].sort((left, right) => left - right);
  }, [chartYear, rows, year]);

  function impactFor(date: string): SaveImpact {
    const existingCents = entryMap.has(date) ? toCents(entryMap.get(date) ?? "0.00") : 0;
    const inCurrentWeek = date >= week.start && date <= week.end;
    return {
      inCurrentWeek,
      weekWithoutCents: weekCents - (inCurrentWeek ? existingCents : 0),
      weeklyGoalCents,
      balanceWithoutCents: currentCents === null ? null : currentCents - existingCents,
    };
  }

  async function persistEntry(date: string, amount: string): Promise<ActionResult> {
    const previous = rows;
    setEntryOverride({ source: entries, rows: upsertEntry(previous, date, amount) });
    const result = await saveEntry({ date, amount });
    if (!result.ok) {
      setEntryOverride({ source: entries, rows: previous });
      return result;
    }
    setToast(`Dia salvo: ${formatBRL(amount)}`);
    router.refresh();
    return result;
  }

  async function persistDelete(date: string): Promise<ActionResult> {
    const previous = rows;
    setEntryOverride({
      source: entries,
      rows: previous.filter((entry) => entry.date !== date),
    });
    const result = await deleteEntry(date);
    if (!result.ok) {
      setEntryOverride({ source: entries, rows: previous });
      return result;
    }
    setToast("Lançamento removido.");
    router.refresh();
    return result;
  }

  async function persistBalance(amount: string): Promise<ActionResult> {
    const previous = balance;
    setBalanceOverride({ source: initialBalance, value: amount });
    const result = await saveInitialBalance(amount);
    if (!result.ok) {
      setBalanceOverride({ source: initialBalance, value: previous });
      return result;
    }
    setToast("Banca salva.");
    router.refresh();
    return result;
  }

  async function persistGoal(amount: string): Promise<ActionResult> {
    if (editingGoal === "monthly") {
      const previous = goalRows;
      setMonthGoalOverride({ source: monthGoals, rows: upsertMonthGoal(previous, viewedKey, amount) });
      const result = await saveGoal({ kind: "monthly", month: viewedKey, amount });
      if (!result.ok) {
        setMonthGoalOverride({ source: monthGoals, rows: previous });
        return result;
      }
      setToast("Meta mensal atualizada.");
      router.refresh();
      return result;
    }

    const previous = weekly;
    setWeeklyOverride({ source: weeklyGoal, value: amount });
    const result = await saveGoal({ kind: "weekly", amount });
    if (!result.ok) {
      setWeeklyOverride({ source: weeklyGoal, value: previous });
      return result;
    }
    setToast("Meta semanal atualizada.");
    router.refresh();
    return result;
  }

  return (
    <div
      className={
        embedded
          ? "mt-6 flex flex-col"
          : "mx-auto flex w-full max-w-6xl flex-1 flex-col px-3 py-5 sm:px-6 sm:py-8"
      }
    >
      <header className="flex flex-col gap-5">
        {embedded ? null : (
        <div className="flex items-center justify-between gap-3">
          <Brand compact />
          <div className="flex items-center gap-2 sm:gap-3">
            {isAdmin ? (
              <span className="rounded-full border border-gold/40 px-2 py-0.5 text-[10px] tracking-wide text-gold uppercase">
                Admin
              </span>
            ) : null}
            <span className="hidden max-w-56 truncate text-sm text-muted sm:inline" title={email}>
              {displayName ?? email}
            </span>
            <LogoutButton />
          </div>
        </div>
        )}

        <div className="grid gap-3 sm:grid-cols-3">
          <article className="rounded-2xl border border-line bg-card p-4">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs tracking-wide text-muted uppercase">Saldo inicial</p>
              <div className="flex items-center">
                <AmountVisibility
                  label="saldo inicial"
                  hidden={hiddenAmounts.initial}
                  onToggle={() => toggleAmount("initial")}
                />
                {balance !== null ? (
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
            </div>
            <p className="mt-2 text-xl font-semibold tabular-nums text-ink">
              {hiddenAmounts.initial ? MASKED_AMOUNT : balance === null ? "Não informado" : formatBRL(balance)}
            </p>
          </article>
          <article className="rounded-2xl border border-line bg-card p-4">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs tracking-wide text-muted uppercase">Saldo atual</p>
              <AmountVisibility
                label="saldo atual"
                hidden={hiddenAmounts.current}
                onToggle={() => toggleAmount("current")}
              />
            </div>
            <p className="mt-2 text-xl font-semibold tabular-nums text-ink">
              {hiddenAmounts.current ? MASKED_AMOUNT : currentCents === null ? "—" : formatBRLFromCents(currentCents)}
            </p>
            <p className="mt-1 text-xs text-faint">Banca inicial + todos os lançamentos</p>
          </article>
          <article className="rounded-2xl border border-line bg-card p-4">
            <div className="flex items-start justify-between gap-2">
              <p className="text-xs tracking-wide text-muted uppercase">
                Resultado de {MONTHS_PT[cursor.month]}
                {cursor.year === year ? "" : ` de ${cursor.year}`}
              </p>
              <div className="flex shrink-0 items-center gap-1">
                {isCurrentMonth ? (
                  <span className="rounded-full border border-gold/40 px-2 py-0.5 text-[10px] tracking-wide text-gold uppercase">
                    Mês atual
                  </span>
                ) : null}
                <AmountVisibility
                  label="resultado do mês"
                  hidden={hiddenAmounts.month}
                  onToggle={() => toggleAmount("month")}
                />
              </div>
            </div>
            <p
              className={`mt-2 text-xl font-semibold tabular-nums ${
                hiddenAmounts.month ? "text-faint" : toneClass(viewed.totalCents)
              }`}
            >
              {hiddenAmounts.month ? MASKED_AMOUNT : formatBRLFromCents(viewed.totalCents)}
            </p>
            {hiddenAmounts.month ? null : <p className="mt-1 text-xs text-faint">{monthComparison}</p>}
          </article>
        </div>
      </header>

      {isAdmin ? (
        <div className="mt-6 flex gap-2" role="tablist" aria-label="Áreas do painel">
          <TabButton selected={tab === "calendario"} onClick={() => setTab("calendario")}>
            Calendário
          </TabButton>
          <TabButton selected={tab === "parceiros"} onClick={() => setTab("parceiros")}>
            Parceiros
          </TabButton>
        </div>
      ) : null}

      {isAdmin && tab === "parceiros" ? (
        <div className="mt-4">
          <PartnersPanel partners={partners} currentCents={currentCents} />
        </div>
      ) : (
      <div className={`${isAdmin ? "mt-4" : "mt-6"} grid items-start gap-4 xl:grid-cols-[minmax(0,1.45fr)_minmax(320px,0.9fr)]`}>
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
            streak={streak}
            bestDay={highlights.bestDay}
            average={highlights.average}
          />
        </div>
        <div className="space-y-4">
          <YearChart
            year={chartYear}
            years={years}
            points={buildYearPoints(chartYear, monthTotals)}
            onYearChange={setChartYear}
          />
          <GoalCard
            title="Meta semanal"
            goalCents={weeklyGoalCents}
            totalCents={weekCents}
            caption={`${formatShortDate(week.start)} – ${formatShortDate(week.end)} · recomeça na segunda`}
            comparison={comparePhrase(weekCents - priorWeekCents, "a semana passada", "Igual à semana passada")}
            onEdit={() => setEditingGoal("weekly")}
          />
          <GoalCard
            title="Meta mensal"
            goalCents={monthlyGoalCents}
            totalCents={viewed.totalCents}
            caption={`${MONTHS_PT[cursor.month]} de ${cursor.year} · ${weeksInViewedMonth} semanas úteis · zera no dia 1`}
            comparison={monthComparison}
            onEdit={() => setEditingGoal("monthly")}
          />
        </div>
      </div>
      )}

      {embedded ? null : (
        <p className="mt-6 text-center text-xs text-faint sm:hidden">{displayName ?? email}</p>
      )}

      {needsBalance ? <BalanceModal mode="create" initialBalance={null} onPersist={persistBalance} /> : null}
      {needsToday ? (
        <TodayModal today={today} impact={impactFor(today)} onSkip={() => setSkippedToday(true)} onPersist={(amount) => persistEntry(today, amount)} />
      ) : null}
      {editingBalance && balance !== null ? (
        <BalanceModal
          mode="edit"
          initialBalance={balance}
          onClose={() => setEditingBalance(false)}
          onPersist={persistBalance}
        />
      ) : null}
      {editingDate && !needsBalance && !needsToday ? (
        <DayModal
          date={editingDate}
          amount={entryMap.get(editingDate) ?? null}
          impact={impactFor(editingDate)}
          onClose={() => setEditingDate(null)}
          onPersist={(amount) => persistEntry(editingDate, amount)}
          onDelete={() => persistDelete(editingDate)}
        />
      ) : null}
      {editingGoal ? (
        <GoalModal
          kind={editingGoal}
          current={editingGoal === "weekly" ? weekly : fromCents(monthlyGoalCents)}
          onClose={() => setEditingGoal(null)}
          onPersist={persistGoal}
        />
      ) : null}
      <Toast message={toast} />
    </div>
  );
}

function upsertMonthGoal(list: MonthGoalDTO[], month: string, amount: string): MonthGoalDTO[] {
  const next = list.filter((goal) => goal.month !== month);
  next.push({ month, amount });
  next.sort((left, right) => left.month.localeCompare(right.month));
  return next;
}

function upsertEntry(list: EntryDTO[], date: string, amount: string): EntryDTO[] {
  const next = list.filter((entry) => entry.date !== date);
  next.push({ date, amount });
  next.sort((left, right) => left.date.localeCompare(right.date));
  return next;
}

function sumBetween(list: EntryDTO[], start: string, end: string) {
  return list.reduce((sum, entry) => {
    if (entry.date < start || entry.date > end) return sum;
    return sum + toCents(entry.amount);
  }, 0);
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

const HIDDEN_AMOUNTS_KEY = "ct-hidden-amounts";
const MASKED_AMOUNT = "••••";

type HiddenAmounts = { initial: boolean; current: boolean; month: boolean };

function readHiddenAmounts(): HiddenAmounts {
  const empty = { initial: false, current: false, month: false };
  try {
    const raw = localStorage.getItem(HIDDEN_AMOUNTS_KEY);
    if (!raw) return empty;
    const parsed = JSON.parse(raw) as Partial<HiddenAmounts>;
    return {
      initial: parsed.initial === true,
      current: parsed.current === true,
      month: parsed.month === true,
    };
  } catch {
    return empty;
  }
}

function TabButton({
  selected,
  onClick,
  children,
}: {
  selected: boolean;
  onClick: () => void;
  children: string;
}) {
  return (
    <button
      type="button"
      role="tab"
      aria-selected={selected}
      onClick={onClick}
      className={`rounded-xl border px-4 py-2 text-sm font-medium transition ${
        selected ? "border-gold/50 bg-card text-ink" : "border-line text-muted hover:text-ink"
      }`}
    >
      {children}
    </button>
  );
}

function AmountVisibility({
  label,
  hidden,
  onToggle,
}: {
  label: string;
  hidden: boolean;
  onToggle: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-pressed={hidden}
      aria-label={hidden ? `Mostrar ${label}` : `Ocultar ${label}`}
      className="rounded-lg p-1.5 text-faint transition hover:bg-white/10 hover:text-ink"
    >
      {hidden ? <EyeOffIcon /> : <EyeIcon />}
    </button>
  );
}

function toneClass(cents: number) {
  if (cents > 0) return "text-gain";
  if (cents < 0) return "text-loss";
  return "text-ink";
}
