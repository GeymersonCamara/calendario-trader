import { z } from "zod";
import { isValidIsoDate } from "@/lib/dates";
import { parseMoneyInput, toCents } from "@/lib/money";

const emailField = z
  .string()
  .trim()
  .min(1, "Informe o e-mail.")
  .max(255, "O e-mail é longo demais.")
  .refine((value) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value), "Informe um e-mail válido.")
  .transform((value) => value.toLowerCase());

const passwordField = z
  .string()
  .min(8, "A senha precisa ter pelo menos 8 caracteres.")
  .max(72, "A senha pode ter no máximo 72 caracteres.")
  .refine((value) => value.trim().length >= 8, "A senha precisa ter pelo menos 8 caracteres.")
  .refine(
    (value) => new TextEncoder().encode(value).length <= 72,
    "A senha pode ter no máximo 72 caracteres.",
  );

const displayNameField = z
  .string()
  .trim()
  .min(2, "Informe como quer ser chamado.")
  .max(40, "Use no máximo 40 caracteres.");

export const credentialsSchema = z.object({
  email: emailField,
  password: passwordField,
});

export const registerSchema = credentialsSchema.extend({
  displayName: displayNameField,
});

export const amountSchema = z
  .string()
  .trim()
  .min(1, "Informe um valor.")
  .transform((value, ctx) => {
    const parsed = parseMoneyInput(value);
    if (parsed === null) {
      ctx.addIssue({
        code: "custom",
        message: "Informe um valor válido. Ex.: 150,00 ou -80,00.",
      });
      return z.NEVER;
    }
    return parsed;
  });

export const dateSchema = z
  .string()
  .trim()
  .refine(isValidIsoDate, "Informe uma data válida.");

export const entrySchema = z.object({
  date: dateSchema,
  amount: amountSchema,
});

export const goalAmountSchema = amountSchema.refine(
  (value) => toCents(value) > 0,
  "A meta precisa ser maior que zero.",
);

const monthKeySchema = z
  .string()
  .regex(/^\d{4}-(0[1-9]|1[0-2])$/, "Informe um mês válido.");

export const partnerSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Informe o nome do parceiro.")
    .max(80, "O nome é longo demais."),
  email: emailField,
  amount: amountSchema.refine((value) => toCents(value) > 0, "O valor investido precisa ser maior que zero."),
});

export const goalSchema = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("weekly"),
    amount: goalAmountSchema,
  }),
  z.object({
    kind: z.literal("monthly"),
    month: monthKeySchema,
    amount: goalAmountSchema,
  }),
]);
