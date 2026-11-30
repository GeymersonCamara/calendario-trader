import assert from "node:assert/strict";
import { buildMonthGrid, currentWeek, todayInSaoPaulo } from "../src/lib/dates";
import { formatBRL, formatBRLCompact, parseMoneyInput, sanitizeMoneyTyping, toCents } from "../src/lib/money";
import { amountSchema, credentialsSchema, dateSchema } from "../src/lib/validators";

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
assert.match(formatBRL("150.00"), /150,00/);
assert.match(formatBRL("-80.50"), /80,50/);
assert.match(formatBRLCompact("1500.00"), /R\$/);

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
assert.deepEqual(currentWeek("2026-11-30"), { start: "2026-11-29", end: "2026-12-05" });
assert.deepEqual(currentWeek("2026-11-29"), { start: "2026-11-29", end: "2026-12-05" });
assert.deepEqual(currentWeek("2026-12-05"), { start: "2026-11-29", end: "2026-12-05" });
assert.deepEqual(currentWeek("2026-12-06"), { start: "2026-12-06", end: "2026-12-12" });

console.log("money e datas ok");
