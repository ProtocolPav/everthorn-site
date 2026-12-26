import { CalendarDotsIcon } from "@phosphor-icons/react";
import { Link } from "@tanstack/react-router";
import { format } from "date-fns";

import { events, type EventData } from "@/config/events.ts";
import { EventStatus } from "@/components/features/events/event-status.tsx";
import { getMenuEvents, isEventLive } from "@/lib/events.ts";
import { cn } from "@/lib/utils";
import { LiveDot } from "./live-dot";
import { MenuLink } from "./menu-link";

const EVENT_LINK =
    "group/event flex items-center rounded-lg outline-none transition-[background-color,scale] duration-150 hover:bg-foreground/8 active:scale-98 focus-visible:ring-2 focus-visible:ring-foreground/70 focus-visible:ring-inset";

function EventImage({ src, className }: { src: string; className?: string }) {
    return (
        <span className={cn("block aspect-video shrink-0 overflow-hidden rounded-md bg-foreground/8", className)}>
            <img
                src={src}
                alt=""
                decoding="async"
                className="size-full object-cover transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover/event:scale-104 motion-reduce:transition-none"
            />
        </span>
    );
}

function MainEvent({ event, now, onNavigate }: { event: EventData; now: Date; onNavigate: () => void }) {
    const isUpcoming = event.startTime > now;
    const isLive = isEventLive(event, now);
    const text = isUpcoming ? (event.teaserText ?? event.description) : event.description;

    return (
        <Link to="/events/$slug" params={{ slug: event.slug }} onClick={onNavigate} className={cn(EVENT_LINK, "gap-5 p-2")}>
            <EventImage src={(isUpcoming && event.teaserImage) || event.image} className="w-[clamp(180px,24vw,280px)]" />
            <span className="min-w-0">
                <span className={cn("flex items-center gap-2 text-sm text-muted-foreground", isLive && "text-emerald-700 dark:text-emerald-300")}>
                    {isLive && <LiveDot />}
                    <span><EventStatus event={event} now={now} /></span>
                </span>
                <span className="mt-1 line-clamp-2 text-[19px] leading-snug">{event.title}</span>
                {text && <span className="mt-1 line-clamp-2 text-[15px] leading-normal text-muted-foreground">{text}</span>}
            </span>
        </Link>
    );
}

/** What the desktop bar opens under Events: what's on or next, then the latest past events. */
export function EventsMenu({ now, onNavigate }: { now: Date; onNavigate: () => void }) {
    const { main, past } = getMenuEvents(events, now, 2);

    return (
        <div data-slot="events-menu" className="grid grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)] gap-4 lg:gap-6">
            {main && <MainEvent event={main} now={now} onNavigate={onNavigate} />}
            <div className="grid grid-cols-1 content-start gap-0.5 border-l border-foreground/10 pl-3 lg:pl-4">
                {past.map((event) => (
                    <Link
                        key={event.slug}
                        to="/events/$slug"
                        params={{ slug: event.slug }}
                        onClick={onNavigate}
                        className={cn(EVENT_LINK, "h-13 gap-3 px-2")}
                    >
                        <EventImage src={event.image} className="w-16" />
                        <span className="min-w-0 leading-tight">
                            <span className="block truncate text-[15px]">{event.title}</span>
                            <span className="text-[13px] text-muted-foreground">{format(event.startTime, "MMMM yyyy")}</span>
                        </span>
                    </Link>
                ))}
                <MenuLink to="/events" activeOptions={{ exact: true }} icon={CalendarDotsIcon} onClick={onNavigate}>
                    All events
                </MenuLink>
            </div>
        </div>
    );
}
