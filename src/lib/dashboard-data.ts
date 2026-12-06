import { desc, eq, inArray, or } from "drizzle-orm";
import { isAdminEmail } from "@/lib/admin";
import { toPublicError } from "@/lib/db-error";
import { getDb } from "@/lib/db";
import { entries, monthGoals, partners, users } from "@/lib/db/schema";
import { todayInSaoPaulo } from "@/lib/dates";
import { formatBRLFromCents, fromCents, toCents } from "@/lib/money";
import { linkPartnerAccount } from "@/lib/partner-link";
import { getSession } from "@/lib/session";
import { buildPartnerDays, currentParticipation, partnerStakeValue } from "@/lib/shares";
import type { DashboardData, PartnerDTO, PartnerViewData } from "@/lib/types";

export type DashboardLoad =
  | { status: "anonymous" }
  | { status: "missing" }
  | { status: "ready"; kind: "owner"; data: DashboardData }
  | { status: "ready"; kind: "member"; earnings: PartnerViewData | null; trades: DashboardData };

export async function loadDashboard(): Promise<DashboardLoad> {
  const session = await getSession();
  if (!session) return { status: "anonymous" };

  try {
    const db = await getDb();
    const [user] = await db
      .select({
        email: users.email,
        displayName: users.displayName,
        initialBalance: users.initialBalance,
        weeklyGoal: users.weeklyGoal,
      })
      .from(users)
      .where(eq(users.id, session.userId))
      .limit(1);

    if (!user) return { status: "missing" };

    if (isAdminEmail(user.email)) {
      return { status: "ready", kind: "owner", data: await loadOwner(session.userId, user, true) };
    }

    const partnerView = await loadPartner(session.userId, user.email, user.displayName);
    return {
      status: "ready",
      kind: "member",
      earnings: partnerView,
      trades: await loadOwner(session.userId, user, false),
    };
  } catch (error) {
    throw toPublicError(error);
  }
}

async function loadOwner(
  userId: string,
  user: {
    email: string;
    displayName: string | null;
    initialBalance: string | null;
    weeklyGoal: string | null;
  },
  admin: boolean,
): Promise<DashboardData> {
  const db = await getDb();
  const rows = await db
    .select({ date: entries.date, amount: entries.amount })
    .from(entries)
    .where(eq(entries.userId, userId))
    .orderBy(entries.date);

  const goals = await db
    .select({ month: monthGoals.month, amount: monthGoals.amount })
    .from(monthGoals)
    .where(eq(monthGoals.userId, userId));

  const partnerRows = admin
    ? await db
        .select({
          id: partners.id,
          name: partners.name,
          email: partners.email,
          investedAmount: partners.investedAmount,
          joinedOn: partners.joinedOn,
          userId: partners.userId,
        })
        .from(partners)
        .where(eq(partners.operatorId, userId))
        .orderBy(partners.createdAt)
    : [];

  const linkedIds = partnerRows.flatMap((partner) => (partner.userId ? [partner.userId] : []));
  const preferredRows = linkedIds.length
    ? await db
        .select({ id: users.id, displayName: users.displayName })
        .from(users)
        .where(inArray(users.id, linkedIds))
    : [];
  const preferredById = new Map(preferredRows.map((row) => [row.id, row.displayName]));
  const initialCents = user.initialBalance === null ? null : toCents(user.initialBalance);
  const stakeInputs = partnerRows.map((partner) => ({
    investedCents: toCents(partner.investedAmount),
    joinedOn: partner.joinedOn,
  }));

  const listed: PartnerDTO[] = partnerRows.map((partner) => {
    const investedCents = toCents(partner.investedAmount);
    const days =
      initialCents === null
        ? []
        : buildPartnerDays(rows, initialCents, investedCents, partner.joinedOn, stakeInputs);
    const stake = partnerStakeValue(days, investedCents);
    return {
      id: partner.id,
      name: partner.name,
      email: partner.email,
      investedAmount: partner.investedAmount,
      currentValue: fromCents(stake.currentCents),
      resultAmount: fromCents(stake.resultCents),
      joinedOn: partner.joinedOn,
      linked: partner.userId !== null,
      preferredName: partner.userId ? (preferredById.get(partner.userId) ?? null) : null,
    };
  });

  return {
    email: user.email,
    displayName: user.displayName,
    initialBalance: user.initialBalance,
    weeklyGoal: user.weeklyGoal ?? "650.00",
    today: todayInSaoPaulo(),
    entries: rows,
    monthGoals: goals,
    isAdmin: admin,
    partners: listed,
  };
}

async function loadPartner(
  userId: string,
  email: string,
  displayName: string | null,
): Promise<PartnerViewData | null> {
  const db = await getDb();
  const [link] = await db
    .select({
      id: partners.id,
      operatorId: partners.operatorId,
      userId: partners.userId,
      name: partners.name,
      email: partners.email,
      investedAmount: partners.investedAmount,
      joinedOn: partners.joinedOn,
    })
    .from(partners)
    .where(or(eq(partners.userId, userId), eq(partners.email, email)))
    .orderBy(desc(partners.createdAt))
    .limit(1);

  if (!link) return null;
  if (link.userId !== userId) await linkPartnerAccount(userId, email);

  const [operator] = await db
    .select({ initialBalance: users.initialBalance })
    .from(users)
    .where(eq(users.id, link.operatorId))
    .limit(1);
  if (!operator) return null;

  const operatorEntries = await db
    .select({ date: entries.date, amount: entries.amount })
    .from(entries)
    .where(eq(entries.userId, link.operatorId))
    .orderBy(entries.date);

  const stakes = await db
    .select({ investedAmount: partners.investedAmount, joinedOn: partners.joinedOn })
    .from(partners)
    .where(eq(partners.operatorId, link.operatorId));

  const investedCents = toCents(link.investedAmount);
  const stakeInputs = stakes.map((stake) => ({
    investedCents: toCents(stake.investedAmount),
    joinedOn: stake.joinedOn,
  }));
  const totalInvestedCents = stakeInputs.reduce((sum, stake) => sum + stake.investedCents, 0);

  if (operator.initialBalance === null) {
    return {
      email,
      displayName,
      name: link.name,
      investedAmount: link.investedAmount,
      shareLabel: "—",
      baseLabel: null,
      today: todayInSaoPaulo(),
      days: [],
    };
  }

  const initialCents = toCents(operator.initialBalance);
  const balanceCents = operatorEntries.reduce((sum, entry) => sum + toCents(entry.amount), initialCents);
  const participation = currentParticipation(investedCents, balanceCents, totalInvestedCents);

  return {
    email,
    displayName,
    name: link.name,
    investedAmount: link.investedAmount,
    shareLabel: participation.baseCents > 0 ? participation.shareLabel : "—",
    baseLabel: participation.baseCents > 0 ? formatBRLFromCents(participation.baseCents) : null,
    today: todayInSaoPaulo(),
    days: buildPartnerDays(operatorEntries, initialCents, investedCents, link.joinedOn, stakeInputs),
  };
}
