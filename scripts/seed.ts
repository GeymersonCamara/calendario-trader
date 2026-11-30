import { config as loadEnv } from "dotenv";
import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { getDb } from "../src/lib/db";
import { entries, users } from "../src/lib/db/schema";
import { todayInSaoPaulo } from "../src/lib/dates";

loadEnv({ path: ".env.local" });
loadEnv({ path: ".env" });

const DEMO_EMAIL = "demo@calendariotrader.local";
const DEMO_PASSWORD = "senha12345";

async function main() {
  if (process.env.NODE_ENV === "production") {
    console.error("Seed bloqueado com NODE_ENV=production.");
    process.exit(1);
  }
  if (process.env.SEED_DEMO !== "1") {
    console.error('Defina SEED_DEMO=1 para criar dados de exemplo. Ex.: $env:SEED_DEMO="1"; npm run db:seed');
    process.exit(1);
  }

  const db = await getDb();
  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 12);
  const [existing] = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.email, DEMO_EMAIL))
    .limit(1);

  const userId = existing
    ? existing.id
    : (
        await db
          .insert(users)
          .values({
            email: DEMO_EMAIL,
            passwordHash,
            initialBalance: "10000.00",
          })
          .returning({ id: users.id })
      )[0].id;

  if (existing) {
    await db
      .update(users)
      .set({ initialBalance: "10000.00" })
      .where(eq(users.id, userId));
  }

  const today = todayInSaoPaulo();
  const cursor = new Date(`${today}T12:00:00Z`);
  let seed = 20261130;

  for (let offset = 0; offset < 90; offset += 1) {
    const date = new Date(cursor);
    date.setUTCDate(cursor.getUTCDate() - offset);
    const iso = date.toISOString().slice(0, 10);
    seed = (seed * 1664525 + 1013904223) >>> 0;
    if (seed % 10 < 3) continue;

    const magnitude = (seed % 80000) / 100;
    const negative = seed % 5 === 0;
    const amount = `${negative ? "-" : ""}${magnitude.toFixed(2)}`;

    await db
      .insert(entries)
      .values({ userId, date: iso, amount, updatedAt: new Date() })
      .onConflictDoUpdate({
        target: [entries.userId, entries.date],
        set: { amount, updatedAt: new Date() },
      });
  }

  console.log("Usuário de exemplo pronto.");
  console.log(`E-mail: ${DEMO_EMAIL}`);
  console.log(`Senha: ${DEMO_PASSWORD}`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
