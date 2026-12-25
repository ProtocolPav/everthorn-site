import { Link } from "@tanstack/react-router";

import { CopyButton } from "@/components/admin/copy-button.tsx";
import { NugIcon } from "@/components/common/nug-icon.tsx";
import { events } from "@/config/events.ts";
import { useNow } from "@/hooks/use-now.ts";
import { eventStatusText, getMenuEvents, isEventLive } from "@/lib/events.ts";
import { mapLink } from "@/lib/map-link.ts";
import { cn } from "@/lib/utils.ts";
import { BulletList, Chapter, CopyChip, Text, TEXT_LINK, TextLink, Topic } from "../parts";

/** Where diamonds for the market go, as x, y, z. */
const MARKET_BARRELS = [80, 0, -20];

/** The event that's on, the next one, or else the last one. */
function CurrentEvent({ className }: { className?: string }) {
    const now = new Date(useNow());
    const { main: event } = getMenuEvents(events, now, 0);
    if (!event) return null;

    return (
        <Link
            to="/events/$slug"
            params={{ slug: event.slug }}
            data-slot="current-event"
            className={cn("group/event block rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-foreground/70 focus-visible:ring-offset-4 focus-visible:ring-offset-background", className)}
        >
            <span className="block aspect-video overflow-hidden rounded-lg bg-foreground/8">
                <img
                    src={(event.startTime > now && event.teaserImage) || event.image}
                    alt=""
                    loading="lazy"
                    decoding="async"
                    className="size-full object-cover transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover/event:scale-103 motion-reduce:transition-none"
                />
            </span>
            <span className={cn("mt-3 block text-sm text-muted-foreground", isEventLive(event, now) && "text-emerald-700 dark:text-emerald-300")}>
                {eventStatusText(event, now)}
            </span>
            <span className="block text-lg leading-snug decoration-1 underline-offset-4 group-hover/event:underline">{event.title}</span>
        </Link>
    );
}

export function ThingsToDo() {
    return (
        <Chapter id="things-to-do" intro="Building is only half of it. There's usually something going on, and you're invited to all of it.">
            <div className="grid items-center gap-x-10 gap-y-6 sm:grid-cols-2">
                <Topic id="events" title="Events">
                    <Text>Four times a year we host a massive community event: UHC, boss fights, dream worlds and more. Everyone who takes part gets a prize.</Text>
                    <Text className="mt-3">
                        <TextLink to="/events">See all events</TextLink>
                    </Text>
                </Topic>
                <CurrentEvent />
            </div>

            <Topic id="quests" title="Quests">
                <Text>
                    Complete quests to earn Nugs and in-game items. Some belong to a storyline, where several quests follow the same plot. Run{" "}
                    <CopyChip value="/quests view" label="Command" /> on Discord to start one.
                </Text>
            </Topic>

            <Topic id="market" title="The monthly market">
                <Text>
                    Every month there's a new themed selection, from high-end goods to common items in bulk. Stock is limited. The list is posted in{" "}
                    <strong>#market</strong> on Discord, and you can pay in two ways.
                </Text>
                <div className="mt-6 grid gap-6 rounded-xl bg-row p-5 sm:grid-cols-2 sm:gap-8 md:p-6">
                    <div>
                        <h4 className="flex items-center gap-2.5 text-[17px] font-bold tracking-normal md:text-[17px]">
                            <img src="/guidelines/items/diamond.png" alt="" width={24} height={24} className="size-6 [image-rendering:pixelated]" />
                            With diamonds
                        </h4>
                        <Text className="mt-2 md:text-base">
                            Put them in a barrel with your name on it at{" "}
                            <span className="font-mono text-[0.9em] whitespace-nowrap text-foreground">
                                80, -20
                                <CopyButton value="80, -20" label="Coordinates" className="ml-0.5 align-middle" />
                            </span>
                            <br />
                            <a
                                href={mapLink(MARKET_BARRELS, "minecraft:overworld")}
                                className={TEXT_LINK}
                            >
                                Show on the map
                            </a>
                        </Text>
                    </div>
                    <div>
                        <h4 className="flex items-center gap-2.5 text-[17px] font-bold tracking-normal md:text-[17px]">
                            <NugIcon size={24} className="mx-1" />
                            With Nugs
                        </h4>
                        <Text className="mt-2 md:text-base">
                            Nugs are our own currency on Discord. Run <CopyChip value="/pay @market payment" label="Command" /> there.
                        </Text>
                    </div>
                    <Text className="sm:col-span-2 md:text-base">Your items then get delivered to you, and you get a DM on Discord when they've arrived.</Text>
                </div>
            </Topic>

            <Topic id="map-and-wiki" title="The map and the wiki">
                <BulletList>
                    <li>
                        <strong>
                            <TextLink to="/map">The world map</TextLink>
                        </strong>{" "}
                        shows every project and landmark, and who's playing where right now.
                    </li>
                    <li>
                        <strong>
                            <TextLink to="/wiki">The wiki</TextLink>
                        </strong>{" "}
                        is our shared memory: history, lore, guides and builds. Any member can write for it.
                    </li>
                </BulletList>
            </Topic>
        </Chapter>
    );
}
