"use client";

import { useId } from "react";
import {
  formatBRL,
  formatPlain,
  isNegativeText,
  parseMoneyInput,
  sanitizeMoneyTyping,
  withSign,
} from "@/lib/money";

type MoneyInputProps = {
  id?: string;
  value: string;
  onChange: (value: string) => void;
  autoFocus?: boolean;
  allowSign?: boolean;
};

export function MoneyInput({
  id,
  value,
  onChange,
  autoFocus = false,
  allowSign = true,
}: MoneyInputProps) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const parsed = parseMoneyInput(value);
  const negative = isNegativeText(value);
  const tone = parsed === null ? "border-line" : negative ? "border-loss" : parsed === "0.00" ? "border-line" : "border-gain";

  return (
    <div className="space-y-3">
      {allowSign ? (
        <div className="grid grid-cols-2 gap-2" role="group" aria-label="Tipo do resultado">
          <button
            type="button"
            aria-pressed={!negative}
            onClick={() => onChange(withSign(value, false))}
            className={`rounded-xl border px-3 py-2 text-sm font-medium transition ${
              !negative
                ? "border-gain bg-gain/10 text-gain"
                : "border-line text-muted hover:text-ink"
            }`}
          >
            Ganho
          </button>
          <button
            type="button"
            aria-pressed={negative}
            onClick={() => onChange(withSign(value, true))}
            className={`rounded-xl border px-3 py-2 text-sm font-medium transition ${
              negative
                ? "border-loss bg-loss/10 text-loss"
                : "border-line text-muted hover:text-ink"
            }`}
          >
            Perda
          </button>
        </div>
      ) : null}
      <div>
        <label htmlFor={inputId} className="mb-2 block text-sm text-muted">
          Valor em reais
        </label>
        <div className="relative">
          <span className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-sm text-faint">
            R$
          </span>
          <input
            id={inputId}
            inputMode="decimal"
            autoComplete="off"
            autoFocus={autoFocus}
            placeholder="0,00"
            value={value}
            onChange={(event) => onChange(sanitizeMoneyTyping(event.target.value))}
            onBlur={() => {
              if (parsed) onChange(formatPlain(parsed));
            }}
            className={`w-full rounded-xl border bg-canvas-2 py-3 pr-3 pl-12 text-lg font-medium tabular-nums text-ink outline-none transition placeholder:text-faint focus:ring-2 focus:ring-gold/40 ${tone}`}
            aria-describedby={`${inputId}-hint`}
          />
        </div>
        <p id={`${inputId}-hint`} className="mt-2 text-xs leading-5 text-faint">
          Use vírgula para os centavos. Exemplos: 150,00 ou -80,00.
          {parsed ? (
            <span className="mt-1 block text-muted">Será salvo como {formatBRL(parsed)}.</span>
          ) : null}
        </p>
      </div>
    </div>
  );
}
