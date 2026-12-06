import assert from "node:assert/strict";
import { buildMonthGrid, currentWeek, previousWeek, shiftIsoDate, shiftMonthKey, todayInSaoPaulo, tradingWeeksInMonth } from "../src/lib/dates";
import { comparePhrase, goalPercent, recordingStreak } from "../src/lib/insights";
import { formatBRL, formatBRLCompact, formatCalendarAmount, fromCents, parseMoneyInput, sanitizeMoneyTyping, toCents } from "../src/lib/money";
import { buildPartnerDays, currentParticipation, formatShare, partnerStakeValue } from "../src/lib/shares";
import { amountSchema, credentialsSchema, dateSchema, goalSchema, registerSchema } from "../src/lib/validators";

assert.equal(parseMoneyInput("150,00"), "150.00");
assert.equal(parseMoneyInput("-80,00"), "-80.00");
assert.equal(parseMoneyInput("1.234,56"), "1234.56");
assert.equal(parseMoneyInput("150"), "150.00");
assert.equal(parseMoneyInput("150,5"), "150.50");
assert.equal(parseMoneyInput("-0"), "0.00");
assert.equal(parseMoneyInput("0,00"), "0.00");
assert.equal(parseMoneyInput("1234.56"), "1234.56");
assert.equal(parseMoneyInput(""), null);
assert.equal(parseMoneyInput("-"), null);
assert.equal(sanitizeMoneyTyping("-80,506"), "-80,50");
assert.equal(toCents("-80.50"), -8050);
assert.equal(toCents("150.00"), 15000);
assert.equal(fromCents(325000), "3250.00");
assert.equal(fromCents(Math.round(325000 / 5)), "650.00");
assert.match(formatBRL("150.00"), /150,00/);
assert.match(formatBRL("-80.50"), /80,50/);
assert.match(formatBRLCompact("1500.00"), /R\$/);
assert.equal(formatCalendarAmount("292.55"), "292,55");
assert.equal(formatCalendarAmount("-80.50"), "-80,50");

assert.equal(
  registerSchema.safeParse({ email: "ana@email.com", password: "12345678", displayName: "Ana" }).success,
  true,
);
assert.equal(
  registerSchema.safeParse({ email: "ana@email.com", password: "12345678", displayName: " " }).success,
  false,
);
const invalidEmail = credentialsSchema.safeParse({ email: "nao-e-email", password: "123" });
assert.equal(invalidEmail.success, false);
if (!invalidEmail.success) {
  assert.match(invalidEmail.error.issues.map((issue) => issue.message).join(" "), /e-mail|senha/i);
}

const amount = amountSchema.safeParse("-80,00");
assert.equal(amount.success, true);
if (amount.success) assert.equal(amount.data, "-80.00");
assert.equal(dateSchema.safeParse("2026-02-31").success, false);
assert.equal(dateSchema.safeParse("2026-11-30").success, true);

assert.equal(todayInSaoPaulo(new Date("2026-11-30T15:00:00Z")), "2026-11-30");
assert.equal(todayInSaoPaulo(new Date("2026-12-01T02:00:00Z")), "2026-11-30");
assert.equal(todayInSaoPaulo(new Date("2026-12-01T03:00:00Z")), "2026-12-01");

const grid = buildMonthGrid(2026, 10);
const days = grid.filter((cell) => cell !== null);
assert.equal(days.length, 30);
assert.equal(days[0]?.date, "2026-11-01");
assert.equal(grid.findIndex((cell) => cell?.day === 1), new Date(Date.UTC(2026, 10, 1)).getUTCDay());
assert.equal(grid.length % 7, 0);
assert.deepEqual(currentWeek("2026-11-30"), { start: "2026-11-30", end: "2026-12-04" });
assert.deepEqual(currentWeek("2026-12-04"), { start: "2026-11-30", end: "2026-12-04" });
assert.deepEqual(currentWeek("2026-12-05"), { start: "2026-11-30", end: "2026-12-04" });
assert.deepEqual(currentWeek("2026-12-06"), { start: "2026-11-30", end: "2026-12-04" });
assert.deepEqual(currentWeek("2026-12-07"), { start: "2026-12-07", end: "2026-12-11" });
assert.equal(shiftIsoDate("2026-11-30", 1), "2026-12-01");
assert.equal(shiftMonthKey("2026-01", -1), "2025-12");
assert.deepEqual(previousWeek("2026-11-30"), { start: "2026-11-23", end: "2026-11-27" });
assert.equal(tradingWeeksInMonth(2026, 10), 5);
assert.equal(tradingWeeksInMonth(2026, 11), 4);
assert.equal(tradingWeeksInMonth(2026, 1), 4);
assert.equal(recordingStreak(["2026-11-28", "2026-11-29", "2026-11-30"], "2026-11-30"), 3);
assert.equal(recordingStreak(["2026-11-28", "2026-11-29"], "2026-11-30"), 2);
assert.equal(recordingStreak(["2026-11-20"], "2026-11-30"), 0);
assert.match(comparePhrase(12000, "outubro"), /a mais que outubro/);
assert.equal(comparePhrase(0, "a semana passada", "Igual à semana passada"), "Igual à semana passada");
assert.equal(goalPercent(45700, 65000), "70,3%");
const goal = goalSchema.safeParse({ kind: "weekly", amount: "650,00" });
assert.equal(goal.success, true);
assert.equal(goalSchema.safeParse({ kind: "monthly", month: "2026-11", amount: "3250,00" }).success, true);
assert.equal(goalSchema.safeParse({ kind: "monthly", month: "2026-13", amount: "3250,00" }).success, false);
assert.equal(goalSchema.safeParse({ kind: "monthly", amount: "0,00" }).success, false);

const partnerStake = [{ investedCents: 50000, joinedOn: "2026-12-01" }];
const partnerDay = buildPartnerDays(
  [{ date: "2026-12-07", amount: "400.00" }],
  200000,
  50000,
  "2026-12-01",
  partnerStake,
);
assert.equal(partnerDay[0]?.amount, "80.00");
assert.equal(partnerDay[0]?.shareLabel, "20%");
assert.equal(
  buildPartnerDays([{ date: "2026-12-07", amount: "-200.00" }], 200000, 50000, "2026-12-01", partnerStake)[0]?.amount,
  "-40.00",
);

const afterPastProfit = buildPartnerDays(
  [
    { date: "2026-11-30", amount: "292.55" },
    { date: "2026-12-07", amount: "400.00" },
  ],
  200000,
  50000,
  "2026-12-01",
  partnerStake,
);
assert.equal(afterPastProfit.length, 1);
assert.equal(afterPastProfit[0]?.date, "2026-12-07");
assert.equal(afterPastProfit[0]?.amount, "71.62");

const twoPartners = buildPartnerDays(
  [{ date: "2026-12-07", amount: "400.00" }],
  200000,
  50000,
  "2026-12-01",
  [
    { investedCents: 50000, joinedOn: "2026-12-01" },
    { investedCents: 50000, joinedOn: "2026-12-01" },
  ],
);
assert.equal(twoPartners[0]?.amount, "66.67");
assert.equal(twoPartners[0]?.shareLabel, "16,67%");
assert.equal(
  buildPartnerDays([{ date: "2026-12-07", amount: "400.00" }], 200000, 50000, "2026-12-01", [
    { investedCents: 50000, joinedOn: "2026-12-01" },
    { investedCents: 50000, joinedOn: "2026-12-10" },
  ])[0]?.amount,
  "80.00",
);
assert.equal(partnerStakeValue(partnerDay, 50000).resultCents, 8000);
assert.equal(partnerStakeValue(partnerDay, 50000).currentCents, 58000);
assert.equal(partnerStakeValue(afterPastProfit, 50000).currentCents, 57162);
assert.equal(formatShare(50000, 250000), "20%");
assert.equal(currentParticipation(50000, 200000, 50000).shareLabel, "20%");
assert.equal(currentParticipation(50000, 200000, 50000).baseCents, 250000);

console.log("money e datas ok");
