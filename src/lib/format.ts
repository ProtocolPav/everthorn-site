export function decomposeDuration(totalSeconds: number): { h: number; m: number; s: number } {
    const h = Math.floor(totalSeconds / 3600);
    const m = Math.floor((totalSeconds % 3600) / 60);
    const s = totalSeconds % 60;
    return { h, m, s };
}

export function formatDuration(totalSeconds: number): string {
    const { h, m, s } = decomposeDuration(totalSeconds);
    const parts: string[] = [];
    if (h) parts.push(`${h}h`);
    if (m) parts.push(`${m}m`);
    if (s || parts.length === 0) parts.push(`${s}s`);
    return parts.join(' ');
}

/** A duration in its two largest units, e.g. "1d 7h", "3h 12m" or "45s". */
export function formatShortDuration(totalSeconds: number): string {
    const seconds = Math.max(0, Math.round(totalSeconds));
    const units: [string, number][] = [
        ['d', Math.floor(seconds / 86_400)],
        ['h', Math.floor(seconds / 3_600) % 24],
        ['m', Math.floor(seconds / 60) % 60],
        ['s', seconds % 60],
    ];
    const first = units.findIndex(([, value]) => value > 0);
    if (first === -1) return '0s';
    return units
        .slice(first, first + 2)
        .filter(([, value]) => value > 0)
        .map(([unit, value]) => `${value}${unit}`)
        .join(' ');
}

export function formatPlaytime(totalSeconds: number | null | undefined, precision: "full" | "hours" = "full"): string {
    if (totalSeconds == null) return "—";

    const totalMinutes = Math.floor(totalSeconds / 60);
    const hours = Math.floor(totalMinutes / 60);
    const minutes = totalMinutes % 60;

    if (precision === "hours") {
        return `${hours}h`;
    }

    if (hours === 0) return `${minutes}m`;
    if (minutes === 0) return `${hours}h`;
    return `${hours}h ${minutes}m`;
}
