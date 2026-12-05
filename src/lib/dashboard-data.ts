import { eq } from "drizzle-orm";
import { toPublicError } from "@/lib/db-error";
import { getDb } from "@/lib/db";
import { entries, monthGoals, users } from "@/lib/db/schema";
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

    const goals = await db
      .select({ month: monthGoals.month, amount: monthGoals.amount })
      .from(monthGoals)
      .where(eq(monthGoals.userId, session.userId));

    return {
      status: "ready",
      data: {
        email: user.email,
        initialBalance: user.initialBalance,
        weeklyGoal: user.weeklyGoal ?? "650.00",
        today: todayInSaoPaulo(),
        entries: rows,
        monthGoals: goals,
      },
    };
  } catch (error) {
    throw toPublicError(error);
  }
}
