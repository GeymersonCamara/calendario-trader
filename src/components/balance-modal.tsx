"use client";

import { useState, useTransition, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { saveInitialBalance } from "@/app/actions/trading";
import { Modal } from "@/components/modal";
import { MoneyInput } from "@/components/money-input";
import { formatPlain, parseMoneyInput } from "@/lib/money";

type BalanceModalProps = {
  mode: "create" | "edit";
  initialBalance: string | null;
  onClose?: () => void;
};

export function BalanceModal({ mode, initialBalance, onClose }: BalanceModalProps) {
  const [text, setText] = useState(initialBalance ? formatPlain(initialBalance) : "");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const router = useRouter();
  const creating = mode === "create";

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const amount = parseMoneyInput(text);
    if (amount === null) {
      setError("Informe o saldo da banca. Ex.: 10.000,00.");
      return;
    }

    setError(null);
    startTransition(async () => {
      const result = await saveInitialBalance(amount);
      if (!result.ok) {
        setError(result.message);
        return;
      }
      router.refresh();
      onClose?.();
    });
  }

  return (
    <Modal
      title={creating ? "Qual o saldo total da sua banca?" : "Ajustar saldo da banca"}
      description={
        creating
          ? "Esse valor entra uma única vez como ponto de partida. O saldo atual soma a banca com todos os resultados lançados. Dá para corrigir depois, pelo lápis ao lado do saldo."
          : "Altere o ponto de partida da banca. Os lançamentos diários não são modificados."
      }
      dismissable={!creating}
      onClose={onClose}
    >
      <form onSubmit={onSubmit} noValidate className="space-y-4">
        <MoneyInput value={text} onChange={setText} autoFocus />
        {error ? (
          <p role="alert" className="rounded-xl border border-loss/40 bg-loss/10 px-3 py-2 text-sm text-loss">
            {error}
          </p>
        ) : null}
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          {creating ? null : (
            <button
              type="button"
              onClick={onClose}
              disabled={pending}
              className="rounded-xl border border-line px-4 py-3 text-sm text-muted transition hover:text-ink disabled:opacity-60"
            >
              Cancelar
            </button>
          )}
          <button
            type="submit"
            disabled={pending}
            className="rounded-xl bg-ink px-4 py-3 text-sm font-semibold text-canvas transition hover:bg-white disabled:cursor-wait disabled:opacity-70"
          >
            {pending ? "Salvando..." : creating ? "Salvar banca" : "Salvar alteração"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
