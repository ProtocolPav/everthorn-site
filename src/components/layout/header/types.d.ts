import type { EventData } from "@/config/events.ts";
import type { NavId } from "@/config/navigation.ts";
import type { useEverthornMember } from "@/hooks/use-everthorn-member.ts";

/** What both forms of the header, the desktop bar and the phone bar, are given. */
export interface HeaderBarProps {
    /** Sits flush against the top of the screen instead of floating, once the page is scrolled. */
    docked: boolean;
    /** The main page the visitor is on. */
    section: NavId | null;
    now: Date;
    /** The event that is on now, if any. */
    liveEvent: EventData | null;
    member: ReturnType<typeof useEverthornMember>;
}
