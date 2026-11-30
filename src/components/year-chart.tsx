"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { MONTHS_PT, MONTHS_SHORT, shiftMonthKey } from "@/lib/dates";
import { comparePhrase } from "@/lib/insights";
import { formatBRLFromCents } from "@/lib/money";

type MonthPoint = {
  short: string;
  label: string;
  total: number;
  cents: number;
  previousCents: number;
  previousLabel: string;
};

type YearChartProps = {
  year: number;
  years: number[];
  points: MonthPoint[];
  onYearChange: (year: number) => void;
};

export function YearChart({ year, years, points, onYearChange }: YearChartProps) {
  const hasMovement = points.some((point) => point.cents !== 0);

  return (
    <section className="rounded-2xl border border-line bg-card p-4 sm:p-5">
      <div className="mb-4 flex items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-ink">Resultado por mês</h2>
          <p className="text-xs text-muted">Soma dos lançamentos de cada mês</p>
        </div>
        <label className="text-xs text-muted">
          Ano
          <select
            value={year}
            onChange={(event) => onYearChange(Number(event.target.value))}
            className="mt-1 block rounded-xl border border-line bg-canvas-2 px-3 py-2 text-sm text-ink outline-none focus:border-gold"
          >
            {years.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="h-[300px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={points} margin={{ top: 8, right: 4, left: 0, bottom: 0 }}>
            <CartesianGrid stroke="#262a33" vertical={false} />
            <XAxis dataKey="short" tick={{ fill: "#9aa3b2", fontSize: 12 }} axisLine={false} tickLine={false} />
            <YAxis
              tick={{ fill: "#9aa3b2", fontSize: 11 }}
              axisLine={false}
              tickLine={false}
              width={72}
              tickFormatter={(value: number) =>
                new Intl.NumberFormat("pt-BR", {
                  style: "currency",
                  currency: "BRL",
                  notation: "compact",
                  maximumFractionDigits: 1,
                }).format(value)
              }
            />
            <ReferenceLine y={0} stroke="#8b93a7" strokeDasharray="4 4" />
            <Tooltip cursor={{ fill: "rgba(255,255,255,0.04)" }} content={<MonthTooltip />} />
            <Bar dataKey="total" radius={[6, 6, 6, 6]} maxBarSize={36}>
              {points.map((point) => (
                <Cell
                  key={point.short}
                  fill={point.cents > 0 ? "#22c55e" : point.cents < 0 ? "#ef4444" : "#3a4150"}
                />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

      {!hasMovement ? (
        <p className="mt-3 text-sm text-muted">Nenhum lançamento em {year}.</p>
      ) : null}

      <ul className="sr-only">
        {points.map((point) => (
          <li key={point.short}>
            {point.label}: {formatBRLFromCents(point.cents)}
          </li>
        ))}
      </ul>
    </section>
  );
}

function MonthTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: Array<{ payload?: MonthPoint }>;
}) {
  const point = payload?.[0]?.payload;
  if (!active || !point) return null;
  const tone = point.cents > 0 ? "text-gain" : point.cents < 0 ? "text-loss" : "text-ink";

  return (
    <div className="rounded-xl border border-line bg-card px-3 py-2 text-sm shadow-lg">
      <p className="text-ink">{point.label}</p>
      <p className={`font-medium tabular-nums ${tone}`}>{formatBRLFromCents(point.cents)}</p>
      <p className="mt-1 text-xs text-muted">
        {comparePhrase(point.cents - point.previousCents, point.previousLabel)}
      </p>
    </div>
  );
}

export function buildYearPoints(year: number, totals: Map<string, number>): MonthPoint[] {
  return MONTHS_PT.map((label, index) => {
    const key = `${year}-${String(index + 1).padStart(2, "0")}`;
    const previousKey = shiftMonthKey(key, -1);
    const [previousYear, previousMonth] = previousKey.split("-").map(Number);
    const previousName = MONTHS_PT[previousMonth - 1].toLocaleLowerCase("pt-BR");
    const cents = totals.get(key) ?? 0;
    return {
      short: MONTHS_SHORT[index],
      label,
      cents,
      total: cents / 100,
      previousCents: totals.get(previousKey) ?? 0,
      previousLabel:
        previousYear === year ? previousName : `${previousName} de ${previousYear}`,
    };
  });
}
