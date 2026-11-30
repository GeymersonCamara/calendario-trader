"use client";

import { useState, useTransition, type FormEvent } from "react";
import { Modal } from "@/components/modal";
import { MoneyInput } from "@/components/money-input";
import { formatPlain, parseMoneyInput, toCents } from "@/lib/money";
import type { ActionResult } from "@/lib/types";

type GoalModalProps = {
  kind: "weekly" | "monthly";
  current: string;
  onClose: () => void;
  onPersist: (amount: string) => Promise<ActionResult>;
};

export function GoalModal({ kind, current, onClose, onPersist }: GoalModalProps) {
  const [text, setText] = useState(formatPlain(current));
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const weekly = kind === "weekly";

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const amount = parseMoneyInput(text);
    if (amount === null || toCents(amount) <= 0) {
      setError("Informe uma meta maior que zero. Ex.: 650,00.");
      return;
    }

    setError(null);
    startTransition(async () => {
      const result = await onPersist(amount);
      if (!result.ok) {
        setError(result.message);
        return;
      }
      onClose();
    });
  }

  return (
    <Modal
      title={weekly ? "Meta semanal" : "Meta mensal"}
      description={
        weekly
          ? "Esse valor vale para cada semana útil, de segunda a sexta, mesmo quando ela atravessa dois meses. A conta recomeça na segunda. A meta do mês é este valor vezes as semanas que começam nele."
          : "Esse valor vale para o mês aberto. Ele se divide pelas semanas úteis que começam nesse mês e atualiza a meta semanal. Os outros meses usam a mesma semanal vezes as semanas deles."
      }
      onClose={onClose}
    >
      <form onSubmit={onSubmit} noValidate className="space-y-4">
        <MoneyInput value={text} onChange={setText} autoFocus allowSign={false} />
        {error ? (
          <p role="alert" className="rounded-xl border border-loss/40 bg-loss/10 px-3 py-2 text-sm text-loss">
            {error}
          </p>
        ) : null}
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={onClose}
            disabled={pending}
            className="rounded-xl border border-line px-4 py-3 text-sm text-muted transition hover:text-ink disabled:opacity-60"
          >
            Cancelar
          </button>
          <button
            type="submit"
            disabled={pending}
            className="rounded-xl bg-ink px-4 py-3 text-sm font-semibold text-canvas transition hover:bg-white disabled:cursor-wait disabled:opacity-70"
          >
            {pending ? "Salvando..." : "Salvar meta"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
