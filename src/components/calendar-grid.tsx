"use client";

import { useRef } from "react";
import { ChevronIcon, PencilIcon } from "@/components/icons";
import { buildMonthGrid, MONTHS_PT, WEEKDAYS_PT } from "@/lib/dates";
import { formatBRL, formatCalendarAmount, toCents } from "@/lib/money";

type CalendarGridProps = {
  year: number;
  month: number;
  today: string;
  entryMap: Map<string, string>;
  notes?: Map<string, string>;
  readOnly?: boolean;
  onShift: (delta: number) => void;
  onToday: () => void;
  onEdit: (date: string) => void;
};

export function CalendarGrid({
  year,
  month,
  today,
  entryMap,
  notes,
  readOnly = false,
  onShift,
  onToday,
  onEdit,
}: CalendarGridProps) {
  const cells = buildMonthGrid(year, month);
  const touchStart = useRef<{ x: number; y: number } | null>(null);

  return (
    <section
      className="rounded-2xl border border-line bg-card p-3 sm:p-5"
      onTouchStart={(event) => {
        const touch = event.changedTouches[0];
        touchStart.current = { x: touch.clientX, y: touch.clientY };
      }}
      onTouchEnd={(event) => {
        const start = touchStart.current;
        touchStart.current = null;
        if (!start) return;
        const touch = event.changedTouches[0];
        const dx = touch.clientX - start.x;
        const dy = touch.clientY - start.y;
        if (Math.abs(dx) < 48 || Math.abs(dx) < Math.abs(dy) * 1.2) return;
        onShift(dx < 0 ? 1 : -1);
      }}
    >
      <div className="mb-4 flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => onShift(-1)}
          aria-label="Mês anterior"
          className="rounded-xl border border-line p-2 text-muted transition hover:text-ink"
        >
          <ChevronIcon direction="left" />
        </button>
        <div className="text-center">
          <h2 className="text-base font-semibold tracking-tight text-ink sm:text-lg">
            {MONTHS_PT[month]} {year}
          </h2>
          <button
            type="button"
            onClick={onToday}
            className="mt-0.5 text-xs text-gold transition hover:text-ink"
          >
            Ir para hoje
          </button>
        </div>
        <button
          type="button"
          onClick={() => onShift(1)}
          aria-label="Próximo mês"
          className="rounded-xl border border-line p-2 text-muted transition hover:text-ink"
        >
          <ChevronIcon direction="right" />
        </button>
      </div>

      <div className="grid grid-cols-7 gap-1 sm:gap-2">
        {WEEKDAYS_PT.map((weekday) => (
          <div
            key={weekday}
            className="pb-1 text-center text-[10px] font-medium tracking-wide text-faint uppercase sm:text-xs"
          >
            {weekday}
          </div>
        ))}
        {cells.map((cell, index) => {
          if (!cell) {
            return <div key={`empty-${index}`} className="min-h-[4.6rem] min-w-0 sm:min-h-[5.6rem]" />;
          }

          const amount = entryMap.get(cell.date) ?? null;
          const note = notes?.get(cell.date) ?? null;
          const cents = amount === null ? null : toCents(amount);
          const tone = cents === null ? "empty" : cents > 0 ? "gain" : cents < 0 ? "loss" : "zero";
          const isToday = cell.date === today;
          const accessible = `${cell.day} de ${MONTHS_PT[month]} de ${year}: ${
            amount === null ? "sem lançamento" : `${formatBRL(amount)}${note ? `, ${note}` : ""}`
          }`;

          return (
            <article
              key={cell.date}
              aria-label={readOnly ? accessible : undefined}
              className={`day-cell day-${tone} relative flex min-h-[4.6rem] min-w-0 flex-col overflow-hidden rounded-lg border p-1 sm:min-h-[5.6rem] sm:p-2 ${
                readOnly ? "day-readonly" : ""
              } ${isToday ? "day-today" : ""}`}
            >
              {readOnly ? null : (
                <button
                  type="button"
                  onClick={() => onEdit(cell.date)}
                  aria-label={accessible}
                  className="absolute inset-0 rounded-lg"
                />
              )}
              <div className="pointer-events-none relative z-10 flex items-start justify-between gap-0.5">
                <span className={`text-[11px] font-medium sm:text-xs ${isToday ? "text-gold" : "text-muted"}`}>
                  {cell.day}
                </span>
                {readOnly ? null : (
                  <button
                    type="button"
                    onClick={(event) => {
                      event.stopPropagation();
                      onEdit(cell.date);
                    }}
                    aria-label={`Editar ${cell.day} de ${MONTHS_PT[month]} de ${year}`}
                    className="pointer-events-auto hidden rounded-md p-1 text-faint transition hover:bg-white/10 hover:text-ink sm:inline-flex"
                  >
                    <PencilIcon />
                  </button>
                )}
              </div>
              {amount !== null ? (
                <div className="pointer-events-none relative z-10 mt-auto max-w-full">
                  <p
                    className={`text-center text-[9px] leading-tight font-semibold break-all tabular-nums sm:text-left sm:text-xs sm:break-normal ${
                      cents !== null && cents > 0
                        ? "text-gain"
                        : cents !== null && cents < 0
                          ? "text-loss"
                          : "text-ink"
                    }`}
                    title={formatBRL(amount)}
                  >
                    <span className="sm:hidden">{formatCalendarAmount(amount)}</span>
                    <span className="hidden sm:inline">{formatBRL(amount)}</span>
                  </p>
                  {note ? (
                    <p className="text-center text-[8px] leading-tight text-faint sm:text-left sm:text-[10px]">{note}</p>
                  ) : null}
                </div>
              ) : (
                <p className="pointer-events-none relative z-10 mt-auto text-[10px] text-faint">—</p>
              )}
            </article>
          );
        })}
      </div>
      <ul className="mt-4 flex flex-wrap gap-x-4 gap-y-1 text-xs text-faint">
        <li className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-gain shadow-[0_0_8px_rgba(34,197,94,0.8)]" />
          Ganho
        </li>
        <li className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-loss shadow-[0_0_8px_rgba(239,68,68,0.7)]" />
          Perda
        </li>
        <li className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-[#5c6575]" />
          Sem lançamento
        </li>
      </ul>
    </section>
  );
}
