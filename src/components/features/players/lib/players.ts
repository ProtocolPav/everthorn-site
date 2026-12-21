import { addYears, differenceInCalendarDays, differenceInMonths, startOfDay } from "date-fns";

/** The next time a birthday (any year, "YYYY-MM-DD") comes round, today included. */
export function nextBirthday(birthday: string, now: Date = new Date()): Date {
    const [, month, day] = birthday.slice(0, 10).split("-").map(Number);
    const today = startOfDay(now);
    const thisYear = new Date(today.getFullYear(), month - 1, day);
    return thisYear < today ? addYears(thisYear, 1) : thisYear;
}

/** "today", "tomorrow" or "in 12 days" until a date. */
export function daysAway(date: Date, now: Date = new Date()): string {
    const days = differenceInCalendarDays(date, now);
    if (days <= 0) return "today";
    if (days === 1) return "tomorrow";
    return `in ${days} days`;
}

/** How long someone has been a member: "2y 9m", "5m", or "New" under a month. */
export function formatMemberFor(joinDate: string, now: Date = new Date()): string {
    const months = differenceInMonths(now, new Date(joinDate));
    if (months < 1) return "New";
    const years = Math.floor(months / 12);
    const rest = months % 12;
    if (!years) return `${rest}m`;
    return rest ? `${years}y ${rest}m` : `${years}y`;
}
