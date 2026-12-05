export type ActionResult = { ok: true } | { ok: false; message: string };

export type EntryDTO = {
  date: string;
  amount: string;
};

export type MonthGoalDTO = {
  month: string;
  amount: string;
};

export type PartnerDTO = {
  id: string;
  name: string;
  email: string;
  investedAmount: string;
  joinedOn: string;
  linked: boolean;
};

export type PartnerDayDTO = {
  date: string;
  amount: string;
  shareLabel: string;
};

export type PartnerViewData = {
  email: string;
  name: string;
  investedAmount: string;
  shareLabel: string;
  baseLabel: string | null;
  today: string;
  days: PartnerDayDTO[];
};

export type DashboardData = {
  email: string;
  initialBalance: string | null;
  weeklyGoal: string;
  today: string;
  entries: EntryDTO[];
  monthGoals: MonthGoalDTO[];
  isAdmin: boolean;
  partners: PartnerDTO[];
};
