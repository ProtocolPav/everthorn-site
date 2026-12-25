import { Link } from "@tanstack/react-router";
import { BookOpenTextIcon, CalendarStarIcon, MapTrifoldIcon, ScrollIcon, StorefrontIcon } from "@phosphor-icons/react";

import { NugIcon } from "@/components/common/nug-icon.tsx";
import { events } from "@/config/events.ts";
import { useNow } from "@/hooks/use-now.ts";
import { eventStatusText, getMenuEvents, isEventLive } from "@/lib/events.ts";
import { mapLink } from "@/lib/map-link.ts";
import { cn } from "@/lib/utils.ts";
import { Chapter, CopyChip, TEXT_LINK, TextLink, Topic } from "../parts";

/** Where diamonds for the market go, as x, y, z. */
const MARKET_BARRELS = [80, 0, -20];

/** The event that's on, the next one, or else the last one. */
function CurrentEvent() {
    const now = new Date(useNow());
    const { main: event } = getMenuEvents(events, now, 0);
    if (!event) return null;

    return (
        <Link
            to="/events/$slug"
            params={{ slug: event.slug }}
            data-slot="current-event"
            className="group/event flex items-center gap-4 rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-foreground/70 focus-visible:ring-offset-4 focus-visible:ring-offset-row"
        >
            <img
                src={(event.startTime > now && event.teaserImage) || event.image}
                alt=""
                loading="lazy"
                decoding="async"
                className="aspect-video w-32 shrink-0 rounded-md bg-foreground/8 object-cover sm:w-40"
            />
            <span className="min-w-0">
                <span className={cn("block text-sm leading-5", isEventLive(event, now) && "text-emerald-700 dark:text-emerald-300")}>{eventStatusText(event, now)}</span>
                <span className="block leading-snug font-bold text-foreground decoration-1 underline-offset-4 group-hover/event:underline">{event.title}</span>
            </span>
        </Link>
    );
}

export function ThingsToDo() {
    return (
        <Chapter id="things-to-do" lead="There's usually something going on, and you're invited.">
            <Topic id="events" title="Events" icon={CalendarStarIcon}>
                <p>
                    <strong>Four big ones a year</strong>: UHC, boss fights, dream worlds and more. Everyone who takes part gets a prize. <TextLink to="/events" className="whitespace-nowrap">See all events</TextLink>
                </p>
                <CurrentEvent />
            </Topic>
            <Topic id="quests" title="Quests" icon={ScrollIcon}>
                <p>
                    Earn <strong>Nugs and in-game items</strong>, and follow storylines that span several quests. Run <CopyChip value="/quests view" label="Command" /> on Discord to start one.
                </p>
            </Topic>
            <Topic id="market" title="Monthly market" icon={StorefrontIcon}>
                <p>
                    A new themed selection every month in <strong>#market</strong> on Discord, while stock lasts. Pay either way, and it gets delivered to you.
                </p>
                <ul className="grid gap-2.5">
                    <li className="flex gap-3">
                        <img src="/guidelines/items/diamond.png" alt="" width={24} height={24} className="size-6 shrink-0 [image-rendering:pixelated]" />
                        <span>
                            <strong>Diamonds:</strong> in a barrel with your name on it, at{" "}
                            <a href={mapLink(MARKET_BARRELS, "minecraft:overworld")} className={cn(TEXT_LINK, "whitespace-nowrap")}>
                                80, -20
                            </a>
                        </span>
                    </li>
                    <li className="flex gap-3">
                        <span className="grid size-6 shrink-0 place-items-center">
                            <NugIcon size={24} />
                        </span>
                        <span>
                            <strong>Nugs,</strong> our own currency: run <CopyChip value="/pay @market payment" label="Command" />
                        </span>
                    </li>
                </ul>
            </Topic>
            <Topic id="map" title="World map" icon={MapTrifoldIcon}>
                <p>
                    Every project and landmark, and who's playing where right now. <TextLink to="/map" className="whitespace-nowrap">Open the map</TextLink>
                </p>
            </Topic>
            <Topic id="wiki" title="Wiki" icon={BookOpenTextIcon}>
                <p>
                    Our history, lore and guides. <strong>Any member can write for it.</strong> <TextLink to="/wiki" className="whitespace-nowrap">Open the wiki</TextLink>
                </p>
            </Topic>
        </Chapter>
    );
}
