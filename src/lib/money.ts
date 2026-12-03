const MAX_INTEGER_DIGITS = 12;

export function parseMoneyInput(input: string): string | null {
  let raw = input.trim().replace(/\s/g, "").replace(/[−–]/g, "-");
  if (!raw) return null;

  let negative = false;
  if (raw.startsWith("+")) raw = raw.slice(1);
  if (raw.startsWith("-")) {
    negative = true;
    raw = raw.slice(1);
  }
  if (!raw || raw === ",") return null;

  const hasComma = raw.includes(",");
  const hasDot = raw.includes(".");

  if (hasComma && hasDot) {
    if (raw.lastIndexOf(",") < raw.lastIndexOf(".")) return null;
    raw = raw.replace(/\./g, "").replace(",", ".");
  } else if (hasComma) {
    if ((raw.match(/,/g) ?? []).length > 1) return null;
    raw = raw.replace(",", ".");
  } else if (hasDot) {
    const parts = raw.split(".");
    if (parts.length > 2) {
      const thousands = parts.every((part, index) =>
        index === 0 ? /^\d{1,3}$/.test(part) : /^\d{3}$/.test(part),
      );
      if (!thousands) return null;
      raw = parts.join("");
    } else {
      const [ints, fraction] = parts;
      if (!/^\d+$/.test(ints) || !/^\d+$/.test(fraction)) return null;
      if (fraction.length === 3) raw = `${ints}${fraction}`;
      else if (fraction.length <= 2) raw = `${ints}.${fraction}`;
      else return null;
    }
  }

  if (!/^\d+(\.\d{1,2})?$/.test(raw)) return null;

  const [ints, fraction = ""] = raw.split(".");
  const normalizedInts = ints.replace(/^0+(?=\d)/, "");
  if (normalizedInts.length > MAX_INTEGER_DIGITS) return null;

  const canonical = `${normalizedInts}.${fraction.padEnd(2, "0")}`;
  if (negative && canonical !== "0.00") return `-${canonical}`;
  return canonical;
}

export function toCents(canonical: string): number {
  const negative = canonical.startsWith("-");
  const [ints, fraction = "00"] = canonical.replace("-", "").split(".");
  const cents = Number(ints) * 100 + Number(fraction.padEnd(2, "0").slice(0, 2));
  return negative ? -cents : cents;
}

export function formatBRL(amount: string | number): string {
  const value = typeof amount === "number" ? amount : Number(amount);
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(value);
}

export function formatBRLFromCents(cents: number): string {
  return formatBRL(cents / 100);
}

export function fromCents(cents: number): string {
  const negative = cents < 0;
  const abs = Math.abs(Math.round(cents));
  const ints = Math.floor(abs / 100);
  const fraction = String(abs % 100).padStart(2, "0");
  return `${negative ? "-" : ""}${ints}.${fraction}`;
}

export function formatCalendarAmount(amount: string): string {
  return new Intl.NumberFormat("pt-BR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number(amount));
}

export function formatBRLCompact(amount: string | number): string {
  const value = typeof amount === "number" ? amount : Number(amount);
  const abs = Math.abs(value);
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
    notation: abs >= 1000 ? "compact" : "standard",
    maximumFractionDigits: abs >= 1000 ? 1 : 2,
  }).format(value);
}

export function formatPlain(canonical: string): string {
  const negative = canonical.startsWith("-");
  const [ints, fraction = "00"] = canonical.replace("-", "").split(".");
  const grouped = ints.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  return `${negative ? "-" : ""}${grouped},${fraction}`;
}

export function sanitizeMoneyTyping(input: string): string {
  const negative = input.trim().startsWith("-") || input.trim().startsWith("−");
  let raw = input.replace(/[−–]/g, "-").replace(/-/g, "").replace(/[^\d,.]/g, "");

  const commaAt = raw.indexOf(",");
  if (commaAt >= 0) {
    const ints = raw.slice(0, commaAt).replace(/\D/g, "");
    const fraction = raw
      .slice(commaAt + 1)
      .replace(/\D/g, "")
      .slice(0, 2);
    raw = `${stripLeadingZeros(ints)},${fraction}`;
  } else {
    raw = stripLeadingZeros(raw.replace(/\D/g, ""));
  }

  if (!raw) return negative ? "-" : "";
  return negative ? `-${raw}` : raw;
}

function stripLeadingZeros(digits: string): string {
  if (!digits) return "";
  const stripped = digits.replace(/^0+(?=\d)/, "");
  return stripped;
}

export function withSign(text: string, negative: boolean): string {
  const unsigned = text.replace(/^[−-]/, "");
  if (!unsigned) return negative ? "-" : "";
  return negative ? `-${unsigned}` : unsigned;
}

export function isNegativeText(text: string): boolean {
  return text.trim().startsWith("-") || text.trim().startsWith("−");
}
