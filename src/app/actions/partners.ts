"use server";

import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { isAdminEmail } from "@/lib/admin";
import { isUniqueViolation } from "@/lib/db-error";
import { getDb } from "@/lib/db";
import { partners, users } from "@/lib/db/schema";
import { todayInSaoPaulo } from "@/lib/dates";
import { requireUserId } from "@/lib/session";
import type { ActionResult } from "@/lib/types";
import { partnerSchema } from "@/lib/validators";

async function requireAdmin() {
  const userId = await requireUserId();
  const db = await getDb();
  const [user] = await db
    .select({ email: users.email })
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);
  if (!user || !isAdminEmail(user.email)) return null;
  return { userId, db };
}

export async function addPartner(input: unknown): Promise<ActionResult> {
  const admin = await requireAdmin();
  if (!admin) return { ok: false, message: "Só o administrador pode adicionar parceiros." };

  const parsed = partnerSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, message: parsed.error.issues[0]?.message ?? "Dados inválidos." };
  }
  if (isAdminEmail(parsed.data.email)) {
    return { ok: false, message: "O administrador não entra como parceiro." };
  }

  try {
    const [account] = await admin.db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.email, parsed.data.email))
      .limit(1);

    await admin.db.insert(partners).values({
      operatorId: admin.userId,
      userId: account?.id ?? null,
      name: parsed.data.name,
      email: parsed.data.email,
      investedAmount: parsed.data.amount,
      joinedOn: todayInSaoPaulo(),
    });
  } catch (error) {
    if (isUniqueViolation(error)) {
      return { ok: false, message: "Este e-mail já está na lista de parceiros." };
    }
    console.error(error);
    return { ok: false, message: "Não foi possível adicionar o parceiro. Tente de novo." };
  }

  revalidatePath("/dashboard");
  return { ok: true };
}

export async function removePartner(id: string): Promise<ActionResult> {
  const admin = await requireAdmin();
  if (!admin) return { ok: false, message: "Só o administrador pode remover parceiros." };

  try {
    await admin.db
      .delete(partners)
      .where(and(eq(partners.id, id), eq(partners.operatorId, admin.userId)));
  } catch (error) {
    console.error(error);
    return { ok: false, message: "Não foi possível remover o parceiro. Tente de novo." };
  }

  revalidatePath("/dashboard");
  return { ok: true };
}
