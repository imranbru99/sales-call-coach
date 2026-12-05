import { ACTION_STATUSES } from "./constants";

export type Parsed<T> = { ok: true; value: T } | { ok: false; error: string };

export function text(value: FormDataEntryValue | null) {
  return typeof value === "string" ? value.trim() : "";
}

export function requireText(value: string, label: string, min: number, max: number): Parsed<string> {
  if (value.length < min) return { ok: false, error: `${label} must be at least ${min} characters.` };
  if (value.length > max) return { ok: false, error: `${label} must be ${max} characters or fewer.` };
  return { ok: true, value };
}

export function parseEmail(value: string): Parsed<string> {
  const email = value.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 160) {
    return { ok: false, error: "Enter a valid email address." };
  }
  return { ok: true, value: email };
}

export function parsePassword(value: string): Parsed<string> {
  if (value.length < 8) return { ok: false, error: "Password must be at least 8 characters." };
  if (value.length > 72) return { ok: false, error: "Password must be 72 characters or fewer." };
  if (!/[A-Za-z]/.test(value) || !/\d/.test(value)) {
    return { ok: false, error: "Password must include a letter and a number." };
  }
  return { ok: true, value };
}

export function parseDateTimeLocal(value: string): Parsed<Date> {
  if (!value) return { ok: false, error: "Date and time are required." };
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return { ok: false, error: "Enter a valid date and time." };
  return { ok: true, value: date };
}

export function parseDateOnly(value: string): Parsed<Date | null> {
  if (!value) return { ok: true, value: null };
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return { ok: false, error: "Enter a valid date." };
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(Date.UTC(year, month - 1, day, 12, 0, 0));
  if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) {
    return { ok: false, error: "Enter a valid date." };
  }
  return { ok: true, value: date };
}

export function parseMoney(value: string): Parsed<number> {
  if (!/^\d+(\.\d{1,2})?$/.test(value)) {
    return { ok: false, error: "Enter a price such as 0 or 24.00." };
  }
  const cents = Math.round(Number(value) * 100);
  if (cents < 0 || cents > 10_000_000) return { ok: false, error: "That price is out of range." };
  return { ok: true, value: cents };
}

export function oneOf<T extends string>(value: string, allowed: readonly T[], label: string): Parsed<T> {
  if ((allowed as readonly string[]).includes(value)) return { ok: true, value: value as T };
  return { ok: false, error: `Choose a valid ${label}.` };
}

export function safeNext(value: string | null | undefined) {
  if (!value) return "/dashboard";
  if (!value.startsWith("/") || value.startsWith("//") || value.includes("\\") || value.includes("://")) {
    return "/dashboard";
  }
  return value;
}

export function slugify(value: string) {
  const slug = value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
  return slug || "post";
}

export function checked(value: FormDataEntryValue | null) {
  return value === "on" || value === "true" || value === "1";
}

export type CallInput = {
  account: string;
  title: string;
  transcript: string;
  happenedAt: Date;
};

export function parseCallForm(formData: FormData): Parsed<CallInput> {
  const account = requireText(text(formData.get("account")), "Account", 2, 120);
  if (!account.ok) return account;
  const title = requireText(text(formData.get("title")), "Title", 2, 140);
  if (!title.ok) return title;
  const transcript = requireText(text(formData.get("transcript")), "Transcript", 12, 20000);
  if (!transcript.ok) return transcript;
  const happenedAt = parseDateTimeLocal(text(formData.get("happenedAt")));
  if (!happenedAt.ok) return happenedAt;
  return {
    ok: true,
    value: {
      account: account.value,
      title: title.value,
      transcript: transcript.value,
      happenedAt: happenedAt.value,
    },
  };
}

export function parseActionStatus(value: string) {
  return oneOf(value || "open", ACTION_STATUSES, "status");
}
