/** Display helpers shared by the dashboard blocks. Pure; `now` is passed in. */

const relative = new Intl.RelativeTimeFormat("en-IN", { numeric: "auto", style: "short" });

const UNITS: readonly [Intl.RelativeTimeFormatUnit, number][] = [
  ["day", 86_400_000],
  ["hour", 3_600_000],
  ["minute", 60_000],
];

/** e.g. "12 min. ago", "yesterday", "3 days ago"; "just now" under a minute. */
export function timeAgo(date: Date, now: Date): string {
  const elapsed = now.getTime() - date.getTime();
  for (const [unit, size] of UNITS) {
    if (Math.abs(elapsed) >= size) return relative.format(-Math.round(elapsed / size), unit);
  }
  return "just now";
}

/** e.g. "waiting 3 days"; for how long something has been pending. */
export function waitingFor(since: Date, now: Date): string {
  const hours = Math.max(0, (now.getTime() - since.getTime()) / 3_600_000);
  if (hours < 1) return "waiting under an hour";
  if (hours < 24) return `waiting ${Math.round(hours)} h`;
  const days = Math.round(hours / 24);
  return `waiting ${days} ${days === 1 ? "day" : "days"}`;
}

export function percent(progress: number | null): string {
  return progress === null ? "—" : `${Math.round(progress * 100)}%`;
}

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/);
  return ((parts[0]?.[0] ?? "") + (parts.length > 1 ? (parts.at(-1)?.[0] ?? "") : "")).toUpperCase() || "?";
}
