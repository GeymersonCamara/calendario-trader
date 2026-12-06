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
  currentValue: string;
  resultAmount: string;
  joinedOn: string;
  linked: boolean;
  preferredName: string | null;
};

export type PartnerDayDTO = {
  date: string;
  amount: string;
  shareLabel: string;
};

export type PartnerViewData = {
  email: string;
  displayName: string | null;
  name: string;
  investedAmount: string;
  shareLabel: string;
  baseLabel: string | null;
  today: string;
  days: PartnerDayDTO[];
};

export type DashboardData = {
  email: string;
  displayName: string | null;
  initialBalance: string | null;
  weeklyGoal: string;
  today: string;
  entries: EntryDTO[];
  monthGoals: MonthGoalDTO[];
  isAdmin: boolean;
  partners: PartnerDTO[];
};
