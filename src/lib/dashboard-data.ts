import { eq } from "drizzle-orm";
import { toPublicError } from "@/lib/db-error";
import { getDb } from "@/lib/db";
import { entries, users } from "@/lib/db/schema";
import { todayInSaoPaulo } from "@/lib/dates";
import { getSession } from "@/lib/session";
import type { DashboardData } from "@/lib/types";

export type DashboardLoad =
  | { status: "anonymous" }
  | { status: "missing" }
  | { status: "ready"; data: DashboardData };

export async function loadDashboard(): Promise<DashboardLoad> {
  const session = await getSession();
  if (!session) return { status: "anonymous" };

  try {
    const db = await getDb();
    const [user] = await db
      .select({
        email: users.email,
        initialBalance: users.initialBalance,
        weeklyGoal: users.weeklyGoal,
        monthlyGoal: users.monthlyGoal,
      })
      .from(users)
      .where(eq(users.id, session.userId))
      .limit(1);

    if (!user) return { status: "missing" };

    const rows = await db
      .select({ date: entries.date, amount: entries.amount })
      .from(entries)
      .where(eq(entries.userId, session.userId))
      .orderBy(entries.date);

    return {
      status: "ready",
      data: {
        email: user.email,
        initialBalance: user.initialBalance,
        weeklyGoal: user.weeklyGoal ?? "650.00",
        monthlyGoal: user.monthlyGoal ?? "2600.00",
        today: todayInSaoPaulo(),
        entries: rows,
      },
    };
  } catch (error) {
    throw toPublicError(error);
  }
}
