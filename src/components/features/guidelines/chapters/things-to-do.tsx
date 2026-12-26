import { Link } from "@tanstack/react-router";
import { BookOpenTextIcon, CalendarStarIcon, MapTrifoldIcon, ScrollIcon, StorefrontIcon } from "@phosphor-icons/react";

import { NugIcon } from "@/components/common/nug-icon.tsx";
import { events } from "@/config/events.ts";
import { useNow } from "@/hooks/use-now.ts";
import { EventStatus } from "@/components/features/events/event-status.tsx";
import { getMenuEvents, isEventLive } from "@/lib/events.ts";
import { mapLink } from "@/lib/map-link.ts";
import { cn } from "@/lib/utils.ts";
import { EventStrip } from "../event-strip";
import { Chapter, CopyChip, ItemSlot, TEXT_LINK, TextLink, Topic } from "../parts";

/** Where diamonds for the market go, as x, y, z. */
const MARKET_BARRELS = [80, 0, -20];

const QUEST_KINDS = [
    { item: "clock", name: "Daily", text: "New every day" },
    { item: "filled_map", name: "Weekly", text: "New every week" },
    { item: "enchanted_book", name: "Storylines", text: "Every now and then" },
];

/** The event that's on, or else the next one. */
function CurrentEvent() {
    const now = new Date(useNow());
    const { main: event } = getMenuEvents(events, now, 0);
    if (!event || event.endTime < now) return null;

    return (
        <p data-slot="current-event">
            <span className={cn(isEventLive(event, now) && "text-emerald-700 dark:text-emerald-300")}><EventStatus event={event} now={now} />:</span>{" "}
            <Link to="/events/$slug" params={{ slug: event.slug }} className={TEXT_LINK}>
                {event.title}
            </Link>
        </p>
    );
}

export function ThingsToDo() {
    return (
        <Chapter id="things-to-do" lead="There's usually something going on, and you're invited.">
            <Topic id="events" title="Events" icon={CalendarStarIcon}>
                <p>
                    <strong>Four big ones a year.</strong> One day you're fishing, the next you're down to your last heart in UHC. Everyone who takes part gets a prize. <TextLink to="/events" className="whitespace-nowrap">See all events</TextLink>
                </p>
                <CurrentEvent />
                <EventStrip />
            </Topic>
            <Topic id="quests" title="Quests" icon={ScrollIcon}>
                <p>
                    Little adventures that earn you <strong>Nugs and in-game items</strong>. Run <CopyChip value="/quests view" label="Command" /> on Discord to start one.
                </p>
                <ul className="mt-1 grid grid-cols-3 gap-2 sm:gap-3">
                    {QUEST_KINDS.map(({ item, name, text }) => (
                        <li key={item} className="leading-snug">
                            <ItemSlot item={item} className="mb-1.5" />
                            <strong className="block">{name}</strong>
                            <span className="block text-[15px] leading-snug">{text}</span>
                        </li>
                    ))}
                </ul>
            </Topic>
            <Topic id="market" title="Monthly market" icon={StorefrontIcon}>
                <p>
                    A new theme every month in <strong>#market</strong> on Discord, while stock lasts. We'll <strong>deliver it to you</strong>.
                </p>
                <ul aria-label="Ways to pay" className="grid gap-2">
                    <li className="flex items-center gap-3">
                        <ItemSlot item="diamond" />
                        <span>
                            <strong>Diamonds:</strong> in a barrel with your name on it, at{" "}
                            <a href={mapLink(MARKET_BARRELS, "minecraft:overworld")} className={cn(TEXT_LINK, "whitespace-nowrap")}>
                                80, -20
                            </a>
                        </span>
                    </li>
                    <li className="flex items-center gap-3">
                        <ItemSlot>
                            <NugIcon size={28} />
                        </ItemSlot>
                        <span>
                            <strong>Nugs,</strong> our own currency: run <CopyChip value="/pay @market payment" label="Command" />
                        </span>
                    </li>
                </ul>
            </Topic>
            <Topic id="map" title="World map" icon={MapTrifoldIcon}>
                <p>
                    Every project and landmark, and <strong>who's playing where right now</strong>. <TextLink to="/map" className="whitespace-nowrap">Open the map</TextLink>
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
