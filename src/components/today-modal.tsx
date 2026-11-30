"use client";

import { useState, useTransition, type FormEvent } from "react";
import { Modal } from "@/components/modal";
import { MoneyInput } from "@/components/money-input";
import { SavePreview, type SaveImpact } from "@/components/save-preview";
import { formatLongDate } from "@/lib/dates";
import { parseMoneyInput } from "@/lib/money";
import type { ActionResult } from "@/lib/types";

type TodayModalProps = {
  today: string;
  impact: SaveImpact;
  onSkip: () => void;
  onPersist: (amount: string) => Promise<ActionResult>;
};

export function TodayModal({ today, impact, onSkip, onPersist }: TodayModalProps) {
  const [text, setText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function save(amount: string) {
    setError(null);
    startTransition(async () => {
      const result = await onPersist(amount);
      if (!result.ok) {
        setError(result.message);
        return;
      }
    });
  }

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const amount = parseMoneyInput(text);
    if (amount === null) {
      setError("Informe o resultado de hoje. Ex.: 150,00 ou -80,00.");
      return;
    }
    save(amount);
  }

  return (
    <Modal
      title="Quanto você fez hoje?"
      description={`Resultado de ${formatLongDate(today)}. Um valor positivo é ganho e um negativo é perda. Se preferir, preencha mais tarde pelo calendário.`}
      dismissable
      onClose={onSkip}
    >
      <form onSubmit={onSubmit} noValidate className="space-y-4">
        <MoneyInput value={text} onChange={setText} autoFocus />
        <SavePreview draft={text} impact={impact} />
        {error ? (
          <p role="alert" className="rounded-xl border border-loss/40 bg-loss/10 px-3 py-2 text-sm text-loss">
            {error}
          </p>
        ) : null}
        <div className="flex flex-col gap-2">
          <button
            type="submit"
            disabled={pending}
            className="rounded-xl bg-ink px-4 py-3 text-sm font-semibold text-canvas transition hover:bg-white disabled:cursor-wait disabled:opacity-70"
          >
            {pending ? "Salvando..." : "Salvar resultado"}
          </button>
          <button
            type="button"
            disabled={pending}
            onClick={() => save("0,00")}
            className="rounded-xl border border-line px-4 py-3 text-sm text-ink transition hover:bg-white/5 disabled:opacity-60"
          >
            Zerar dia (R$ 0,00)
          </button>
          <button
            type="button"
            disabled={pending}
            onClick={onSkip}
            className="rounded-xl px-4 py-2 text-sm text-muted transition hover:text-ink disabled:opacity-60"
          >
            Preencher depois
          </button>
        </div>
      </form>
    </Modal>
  );
}
