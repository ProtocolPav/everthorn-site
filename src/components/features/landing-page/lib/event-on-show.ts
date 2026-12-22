interface Dated {
    startTime: Date;
    endTime: Date;
    hidden?: boolean;
}

/** The event to talk about: the one that is on, else the next one. */
export function eventOnShow<T extends Dated>(events: T[], now: Date): { event: T; isOn: boolean } | null {
    const open = events.filter((event) => !event.hidden && event.endTime >= now).sort((a, b) => a.startTime.getTime() - b.startTime.getTime());
    if (open.length === 0) return null;
    return { event: open[0], isOn: open[0].startTime <= now };
}
