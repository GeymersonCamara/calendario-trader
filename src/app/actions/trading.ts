"use server";

import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { getDb } from "@/lib/db";
import { entries, monthGoals, users } from "@/lib/db/schema";
import { requireUserId } from "@/lib/session";
import type { ActionResult } from "@/lib/types";
import { amountSchema, entrySchema, dateSchema, goalSchema } from "@/lib/validators";

function failure(error: unknown): ActionResult {
  const message = error instanceof Error ? error.message : "";
  console.error(error);
  if (message.includes("DATABASE_URL")) {
    return { ok: false, message: "Banco de dados não configurado." };
  }
  return { ok: false, message: "Não foi possível salvar. Tente de novo." };
}

export async function saveInitialBalance(input: unknown): Promise<ActionResult> {
  const userId = await requireUserId();
  const parsed = amountSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, message: parsed.error.issues[0]?.message ?? "Valor inválido." };
  }

  try {
    const db = await getDb();
    await db
      .update(users)
      .set({ initialBalance: parsed.data })
      .where(eq(users.id, userId));
  } catch (error) {
    return failure(error);
  }

  revalidatePath("/dashboard");
  return { ok: true };
}

export async function saveEntry(input: unknown): Promise<ActionResult> {
  const userId = await requireUserId();
  const parsed = entrySchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, message: parsed.error.issues[0]?.message ?? "Dados inválidos." };
  }

  try {
    const now = new Date();
    const db = await getDb();
    await db
      .insert(entries)
      .values({
        userId,
        date: parsed.data.date,
        amount: parsed.data.amount,
        updatedAt: now,
      })
      .onConflictDoUpdate({
        target: [entries.userId, entries.date],
        set: { amount: parsed.data.amount, updatedAt: now },
      });
  } catch (error) {
    return failure(error);
  }

  revalidatePath("/dashboard");
  return { ok: true };
}

export async function saveGoal(input: unknown): Promise<ActionResult> {
  const userId = await requireUserId();
  const parsed = goalSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, message: parsed.error.issues[0]?.message ?? "Valor inválido." };
  }

  try {
    const db = await getDb();
    if (parsed.data.kind === "weekly") {
      await db.update(users).set({ weeklyGoal: parsed.data.amount }).where(eq(users.id, userId));
    } else {
      const now = new Date();
      await db
        .insert(monthGoals)
        .values({
          userId,
          month: parsed.data.month,
          amount: parsed.data.amount,
          updatedAt: now,
        })
        .onConflictDoUpdate({
          target: [monthGoals.userId, monthGoals.month],
          set: { amount: parsed.data.amount, updatedAt: now },
        });
    }
  } catch (error) {
    return failure(error);
  }

  revalidatePath("/dashboard");
  return { ok: true };
}

export async function deleteEntry(input: unknown): Promise<ActionResult> {
  const userId = await requireUserId();
  const parsed = dateSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, message: parsed.error.issues[0]?.message ?? "Data inválida." };
  }

  try {
    const db = await getDb();
    await db
      .delete(entries)
      .where(and(eq(entries.userId, userId), eq(entries.date, parsed.data)));
  } catch (error) {
    return failure(error);
  }

  revalidatePath("/dashboard");
  return { ok: true };
}
