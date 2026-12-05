export type ActionResult = { ok: true } | { ok: false; message: string };

export type EntryDTO = {
  date: string;
  amount: string;
};

export type MonthGoalDTO = {
  month: string;
  amount: string;
};

export type DashboardData = {
  email: string;
  initialBalance: string | null;
  weeklyGoal: string;
  today: string;
  entries: EntryDTO[];
  monthGoals: MonthGoalDTO[];
};
