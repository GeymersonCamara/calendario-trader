export function isUniqueViolation(error: unknown): boolean {
  const seen = new Set<unknown>();
  let current: unknown = error;

  while (current && typeof current === "object" && !seen.has(current)) {
    seen.add(current);
    if ("code" in current && (current as { code?: unknown }).code === "23505") return true;
    current = "cause" in current ? (current as { cause?: unknown }).cause : undefined;
  }

  return false;
}

export function toPublicError(error: unknown): Error {
  const message = error instanceof Error ? error.message : "";
  console.error(error);

  if (message.includes("DATABASE_URL") || message.includes("AUTH_SECRET")) {
    return new Error(
      "O servidor ainda não está configurado. Defina DATABASE_URL e AUTH_SECRET.",
    );
  }

  if (/does not exist/i.test(message) || message.includes("42P01")) {
    return new Error("As tabelas ainda não existem. Rode npm run db:push.");
  }

  return new Error("Não foi possível consultar seus dados. Tente de novo em instantes.");
}
