import { LocalDate } from "@/components/common/local-date.tsx";
import type { EventData } from "@/config/events.ts";
import { getEventStatus } from "@/lib/events.ts";

/** "Live until 31 December", "Starts 3 January" or "Ended 1 November". */
function EventStatus({ event, now }: { event: Pick<EventData, "startTime" | "endTime">; now: Date }) {
    const { label, date } = getEventStatus(event, now);
    return (
        <>
            {label} <LocalDate date={date} options={{ day: "numeric", month: "long" }} locale="en-GB" />
        </>
    );
}

export { EventStatus };
