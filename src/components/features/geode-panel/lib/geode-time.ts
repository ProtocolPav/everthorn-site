import { differenceInCalendarDays, format, isSameYear } from "date-fns";

/** Geode's times are in UTC, mostly without saying so: "2026-12-31 08:35:45.138003". */
export function parseGeodeTime(value: string): Date {
    const [, date, time, fraction = "", zone] =
        /^(\d{4}-\d{2}-\d{2})[T ](\d{2}:\d{2}:\d{2})(?:\.(\d+))?\s*(Z|[+-]\d{2}:?\d{2})?$/.exec(value.trim()) ?? [];
    if (!date) return new Date(NaN);
    return new Date(`${date}T${time}.${fraction.slice(0, 3).padEnd(3, "0")}${zone ?? "Z"}`);
}

/** "1 Dec", with the year only when it isn't this year. */
function formatDay(date: Date, now: Date): string {
    return format(date, isSameYear(date, now) ? "d MMM" : "d MMM yyyy");
}

/** When a backup was made: "Today, 14:10", "Yesterday, 22:10" or "1 Dec, 11:30". */
export function formatMoment(date: Date, now: Date): string {
    const days = differenceInCalendarDays(now, date);
    const day = days === 0 ? "Today" : days === 1 ? "Yesterday" : formatDay(date, now);
    return `${day}, ${format(date, "HH:mm")}`;
}

/** The same inside a sentence: "today at 14:10", "yesterday at 22:10" or "on 1 Dec at 11:30". */
export function formatMomentInline(date: Date, now: Date): string {
    const days = differenceInCalendarDays(now, date);
    const day = days === 0 ? "today" : days === 1 ? "yesterday" : `on ${formatDay(date, now)}`;
    return `${day} at ${format(date, "HH:mm")}`;
}

function minutesBetween(from: number, to: number): number {
    return Math.max(0, Math.floor((to - from) / 60_000));
}

/** How long ago in its largest unit: "Just now", "24m ago", "3h ago" or "2d ago". */
export function formatAgo(date: Date, now: Date): string {
    const minutes = minutesBetween(date.getTime(), now.getTime());
    if (minutes < 1) return "Just now";
    if (minutes < 60) return `${minutes}m ago`;
    const hours = Math.floor(minutes / 60);
    return hours < 24 ? `${hours}h ago` : `${Math.floor(hours / 24)}d ago`;
}

/** The line under "Updates": "Checked just now" or "Checked 5 minutes ago". */
export function formatChecked(checkedAt: number, now: number): string {
    const minutes = minutesBetween(checkedAt, now);
    if (minutes < 1) return "Checked just now";
    if (minutes < 60) return `Checked ${minutes} ${minutes === 1 ? "minute" : "minutes"} ago`;
    const hours = Math.floor(minutes / 60);
    return `Checked ${hours} ${hours === 1 ? "hour" : "hours"} ago`;
}
