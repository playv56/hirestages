import type { Job } from "./types";

const DAY = 24 * 60 * 60 * 1000;

export function initials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

export function salaryRange({ salary_min: min, salary_max: max }: Job): string | null {
  const thousands = (value: number) => `$${Math.round(value / 1000)}k`;
  if (min !== null && max !== null) return `${thousands(min)}–${thousands(max)}`;
  if (min !== null) return `From ${thousands(min)}`;
  if (max !== null) return `Up to ${thousands(max)}`;
  return null;
}

export const isRecent = (item: { created_at: string }, days: number, now = Date.now()) =>
  now - Date.parse(item.created_at) < days * DAY;

export const addedInLastDays = (items: { created_at: string }[], days: number, now = Date.now()) =>
  items.filter((item) => isRecent(item, days, now)).length;

export function startOfMonth(now = new Date()) {
  return new Date(now.getFullYear(), now.getMonth(), 1).getTime();
}

export function startOfQuarter(now = new Date()) {
  return new Date(now.getFullYear(), Math.floor(now.getMonth() / 3) * 3, 1).getTime();
}
