"use client";

import { useState, useTransition, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { deleteEntry, saveEntry } from "@/app/actions/trading";
import { Modal } from "@/components/modal";
import { MoneyInput } from "@/components/money-input";
import { formatLongDate } from "@/lib/dates";
import { formatPlain, parseMoneyInput } from "@/lib/money";

type DayModalProps = {
  date: string;
  amount: string | null;
  onClose: () => void;
};

export function DayModal({ date, amount, onClose }: DayModalProps) {
  const [text, setText] = useState(amount ? formatPlain(amount) : "");
  const [error, setError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [pending, startTransition] = useTransition();
  const router = useRouter();
  const exists = amount !== null;

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed = parseMoneyInput(text);
    if (parsed === null) {
      setError("Informe o resultado do dia. Ex.: 150,00 ou -80,00.");
      return;
    }

    setError(null);
    startTransition(async () => {
      const result = await saveEntry({ date, amount: parsed });
      if (!result.ok) {
        setError(result.message);
        return;
      }
      router.refresh();
      onClose();
    });
  }

  function remove() {
    setError(null);
    startTransition(async () => {
      const result = await deleteEntry(date);
      if (!result.ok) {
        setError(result.message);
        return;
      }
      router.refresh();
      onClose();
    });
  }

  return (
    <Modal
      title={`Resultado de ${formatLongDate(date)}`}
      description="Crie ou altere o lançamento deste dia. A restrição é de um resultado por data."
      onClose={onClose}
    >
      <form onSubmit={onSubmit} noValidate className="space-y-4">
        <MoneyInput value={text} onChange={setText} autoFocus />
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
            {pending ? "Salvando..." : exists ? "Salvar alteração" : "Salvar lançamento"}
          </button>
          <button
            type="button"
            onClick={onClose}
            disabled={pending}
            className="rounded-xl border border-line px-4 py-3 text-sm text-muted transition hover:text-ink disabled:opacity-60"
          >
            Cancelar
          </button>
          {exists && !confirmDelete ? (
            <button
              type="button"
              onClick={() => setConfirmDelete(true)}
              disabled={pending}
              className="rounded-xl px-4 py-2 text-sm text-loss transition hover:bg-loss/10 disabled:opacity-60"
            >
              Remover lançamento
            </button>
          ) : null}
          {exists && confirmDelete ? (
            <div className="rounded-xl border border-loss/40 bg-loss/10 p-3">
              <p className="text-sm text-ink">Remover o resultado deste dia?</p>
              <div className="mt-3 flex gap-2">
                <button
                  type="button"
                  onClick={remove}
                  disabled={pending}
                  className="rounded-lg bg-loss px-3 py-2 text-sm font-semibold text-white disabled:opacity-70"
                >
                  {pending ? "Removendo..." : "Confirmar exclusão"}
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDelete(false)}
                  disabled={pending}
                  className="rounded-lg px-3 py-2 text-sm text-muted"
                >
                  Voltar
                </button>
              </div>
            </div>
          ) : null}
        </div>
      </form>
    </Modal>
  );
}
