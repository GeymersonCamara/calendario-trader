"use client";

import { useState, useTransition, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { addPartner, removePartner } from "@/app/actions/partners";
import { formatShortDate } from "@/lib/dates";
import { formatBRL, formatBRLFromCents, sanitizeMoneyTyping, toCents } from "@/lib/money";
import { currentParticipation } from "@/lib/shares";
import type { PartnerDTO } from "@/lib/types";

type PartnersPanelProps = {
  partners: PartnerDTO[];
  currentCents: number | null;
};

export function PartnersPanel({ partners, currentCents }: PartnersPanelProps) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [amount, setAmount] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [pending, startTransition] = useTransition();
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [override, setOverride] = useState<{ source: PartnerDTO[]; rows: PartnerDTO[] } | null>(null);
  const rows = override?.source === partners ? override.rows : partners;
  const totalInvestedCents = rows.reduce((sum, partner) => sum + toCents(partner.investedAmount), 0);
  const baseCents = currentCents === null ? null : currentCents + totalInvestedCents;

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    const previous = rows;
    setSaving(true);
    startTransition(async () => {
      const result = await addPartner({ name, email, amount });
      setSaving(false);
      if (!result.ok) {
        setOverride({ source: partners, rows: previous });
        setError(result.message);
        return;
      }
      setName("");
      setEmail("");
      setAmount("");
      router.refresh();
    });
  }

  function resultTone(amount: string) {
    const cents = toCents(amount);
    if (cents > 0) return "text-gain";
    if (cents < 0) return "text-loss";
    return "text-muted";
  }

  function onRemove(id: string) {
    const previous = rows;
    setOverride({
      source: partners,
      rows: previous.filter((partner) => partner.id !== id),
    });
    setConfirmId(null);
    startTransition(async () => {
      const result = await removePartner(id);
      if (!result.ok) {
        setOverride({ source: partners, rows: previous });
        setError(result.message);
        return;
      }
      router.refresh();
    });
  }

  return (
    <section className="space-y-4">
      <div className="rounded-2xl border border-line bg-card p-4 sm:p-5">
        <h2 className="text-base font-semibold text-ink">Adicionar parceiro</h2>
        <p className="mt-1 text-sm leading-6 text-muted">
          O e-mail liga o parceiro à conta dele. A participação é o valor investido dividido pelo seu saldo
          atual somado a todos os investimentos. O valor atual soma esse investimento à parte dele em cada dia
          de operação, para você saber quanto entregar depois.
        </p>
        <form onSubmit={onSubmit} className="mt-4 grid gap-3 sm:grid-cols-[1fr_1fr_11rem_auto] sm:items-end">
          <label className="block text-sm text-muted">
            Nome
            <input
              value={name}
              onChange={(event) => setName(event.target.value)}
              required
              maxLength={80}
              autoComplete="name"
              placeholder="Nome do parceiro"
              className="mt-2 w-full rounded-xl border border-line bg-canvas-2 px-3.5 py-3 text-ink outline-none transition placeholder:text-faint focus:border-gold focus:ring-2 focus:ring-gold/30"
            />
          </label>
          <label className="block text-sm text-muted">
            E-mail
            <input
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
              autoComplete="off"
              placeholder="parceiro@email.com"
              className="mt-2 w-full rounded-xl border border-line bg-canvas-2 px-3.5 py-3 text-ink outline-none transition placeholder:text-faint focus:border-gold focus:ring-2 focus:ring-gold/30"
            />
          </label>
          <label className="block text-sm text-muted">
            Valor investido
            <input
              value={amount}
              onChange={(event) => setAmount(sanitizeMoneyTyping(event.target.value))}
              required
              inputMode="decimal"
              placeholder="500,00"
              className="mt-2 w-full rounded-xl border border-line bg-canvas-2 px-3.5 py-3 text-ink tabular-nums outline-none transition placeholder:text-faint focus:border-gold focus:ring-2 focus:ring-gold/30"
            />
          </label>
          <button
            type="submit"
            disabled={pending}
            className="rounded-xl bg-ink px-4 py-3 text-sm font-semibold text-canvas transition hover:bg-white disabled:cursor-wait disabled:opacity-70"
          >
            {saving ? "Salvando..." : "Adicionar"}
          </button>
        </form>
        {error ? (
          <p role="alert" className="mt-3 rounded-xl border border-loss/40 bg-loss/10 px-3 py-2 text-sm text-loss">
            {error}
          </p>
        ) : null}
      </div>

      <div className="rounded-2xl border border-line bg-card p-4 sm:p-5">
        <h2 className="text-base font-semibold text-ink">Parceiros</h2>
        {rows.length === 0 ? (
          <p className="mt-3 text-sm text-muted">Nenhum parceiro ainda.</p>
        ) : (
          <ul className="mt-3 divide-y divide-line">
            {rows.map((partner) => {
              const participation =
                baseCents === null || baseCents <= 0
                  ? null
                  : currentParticipation(toCents(partner.investedAmount), currentCents ?? 0, totalInvestedCents);
              return (
                <li key={partner.id} className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0">
                    <p className="truncate font-medium text-ink">{partner.name}</p>
                    <p className="truncate text-sm text-muted">{partner.email}</p>
                    <p className="mt-1 text-xs text-faint">
                      Desde {formatShortDate(partner.joinedOn)} ·{" "}
                      {partner.linked ? "Conta vinculada" : "A conta entra quando este e-mail se cadastrar"}
                      {partner.preferredName && partner.preferredName !== partner.name
                        ? ` · Quer ser chamado de ${partner.preferredName}`
                        : ""}
                    </p>
                  </div>
                  <div className="flex items-center justify-between gap-4 sm:justify-end">
                    <div className="text-left sm:text-right">
                      <p className="text-xs text-muted">Valor atual</p>
                      <p className="font-semibold tabular-nums text-ink">{formatBRL(partner.currentValue)}</p>
                      <p className={`text-xs tabular-nums ${resultTone(partner.resultAmount)}`}>
                        Rendimento {formatBRL(partner.resultAmount)}
                      </p>
                      <p className="text-xs tabular-nums text-faint">Investido {formatBRL(partner.investedAmount)}</p>
                      <p className="text-xs text-gold">
                        {participation && participation.baseCents > 0
                          ? `${participation.shareLabel} de ${formatBRLFromCents(participation.baseCents)}`
                          : "Participação indisponível"}
                      </p>
                    </div>
                    {confirmId === partner.id ? (
                      <button
                        type="button"
                        onClick={() => onRemove(partner.id)}
                        className="rounded-xl border border-loss/50 px-3 py-2 text-sm text-loss transition hover:bg-loss/10"
                      >
                        Confirmar
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmId(partner.id)}
                        className="rounded-xl border border-line px-3 py-2 text-sm text-muted transition hover:text-ink"
                      >
                        Remover
                      </button>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </section>
  );
}
