import { and, eq, isNull } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { partners } from "@/lib/db/schema";

export async function linkPartnerAccount(userId: string, email: string) {
  const db = await getDb();
  await db
    .update(partners)
    .set({ userId })
    .where(and(eq(partners.email, email), isNull(partners.userId)));
}
