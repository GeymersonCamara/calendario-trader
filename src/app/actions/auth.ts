"use server";

import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { linkPartnerAccount } from "@/lib/partner-link";
import { isUniqueViolation } from "@/lib/db-error";
import { getDb } from "@/lib/db";
import { users } from "@/lib/db/schema";
import { clearSession, setSession } from "@/lib/session";
import type { ActionResult } from "@/lib/types";
import { credentialsSchema, registerSchema } from "@/lib/validators";

const DUMMY_HASH = "$2b$12$ETTHz5gmFpNz/OHn0/rMUeWxmx87lc8ipojS/56A7I0JOT9w9bWky";

function failure(error: unknown, fallback: string): ActionResult {
  const message = error instanceof Error ? error.message : "";
  console.error(error);
  if (message.includes("DATABASE_URL") || message.includes("AUTH_SECRET")) {
    return {
      ok: false,
      message: "Servidor sem configuração. Defina DATABASE_URL e AUTH_SECRET.",
    };
  }
  return { ok: false, message: fallback };
}

export async function register(input: unknown): Promise<ActionResult> {
  const parsed = registerSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, message: parsed.error.issues[0]?.message ?? "Dados inválidos." };
  }

  try {
    const passwordHash = await bcrypt.hash(parsed.data.password, 12);
    const db = await getDb();
    const [created] = await db
      .insert(users)
      .values({
        email: parsed.data.email,
        displayName: parsed.data.displayName,
        passwordHash,
      })
      .returning({ id: users.id });

    await linkPartnerAccount(created.id, parsed.data.email);
    await setSession(created.id, parsed.data.email);
  } catch (error) {
    if (isUniqueViolation(error)) {
      return { ok: false, message: "Este e-mail já está cadastrado." };
    }
    return failure(error, "Não foi possível criar a conta. Tente de novo.");
  }

  redirect("/dashboard");
}

export async function login(input: unknown): Promise<ActionResult> {
  const parsed = credentialsSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, message: parsed.error.issues[0]?.message ?? "Dados inválidos." };
  }

  try {
    const db = await getDb();
    const [user] = await db
      .select({ id: users.id, passwordHash: users.passwordHash })
      .from(users)
      .where(eq(users.email, parsed.data.email))
      .limit(1);

    const hash = user?.passwordHash ?? DUMMY_HASH;
    const matches = await bcrypt.compare(parsed.data.password, hash);
    if (!user || !matches) {
      return { ok: false, message: "E-mail ou senha inválidos." };
    }

    await linkPartnerAccount(user.id, parsed.data.email);
    await setSession(user.id, parsed.data.email);
  } catch (error) {
    return failure(error, "Não foi possível entrar. Tente de novo.");
  }

  redirect("/dashboard");
}

export async function logout() {
  await clearSession();
  redirect("/login");
}
