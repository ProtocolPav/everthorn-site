import { Link } from "@tanstack/react-router";

import { BlockIcon } from "@/components/features/landing-page/block-icon.tsx";
import { Chapter, ChapterText } from "@/components/features/landing-page/chapter.tsx";
import type { BlockTiles } from "@/components/features/landing-page/config/town-tiles.ts";
import { eventOnShow } from "@/components/features/landing-page/lib/event-on-show.ts";
import { events } from "@/config/events.ts";

const EXTRAS: { block: BlockTiles; name: string; text: string }[] = [
    { block: { top: "planks_spruce", side: "notices" }, name: "Quests", text: "Written by the community, with rewards at the end." },
    { block: { top: "crafting_top", side: "crafting_side" }, name: "Our own add-ons", text: "Made for this server, so you won't find them anywhere else." },
    { block: { top: "path_top", side: "path_side" }, name: "One road system", text: "Every project connects to it. You can walk to everyone." },
];

function dayAndMonth(date: Date): string {
    return date.toLocaleDateString("en-GB", { day: "numeric", month: "long", timeZone: "UTC" });
}

/** The event that is on at the moment, or the next one. */
function EventOnShow() {
    const shown = eventOnShow(events, new Date());
    if (!shown) return null;
    const { event, isOn } = shown;
    return (
        <Link
            to="/events/$slug"
            params={{ slug: event.slug }}
            className="group flex items-center gap-4 bg-white/8 p-3 outline-none short:p-2 hover:bg-white/14 focus-visible:ring-[3px] focus-visible:ring-white"
        >
            <img src={event.image} alt="" loading="lazy" className="aspect-video w-28 shrink-0 object-cover md:w-32 short:w-20" />
            <span className="space-y-1">
                <span className="block text-[14px] text-white/75">
                    {isOn ? `On now, until ${dayAndMonth(event.endTime)}` : `Coming up on ${dayAndMonth(event.startTime)}`}
                </span>
                <span className="block font-minecraft-seven text-[17px] leading-snug underline-offset-4 short:text-[15px] group-hover:underline">{event.title}</span>
            </span>
        </Link>
    );
}

/** Day, sunset and night in the town: who lives here, what there is to do, and what happens after dark. */
function DayTour() {
    return (
        <>
            <Chapter shot="people" title="Meet the neighbours">
                <ChapterText>
                    We've always believed the best part of Minecraft was never the blocks. It's the people placing them next to you.
                </ChapterText>
                <ChapterText>
                    So expect help moving in, opinions about your roof, and someone at your door with a stack of bread. Everybody here was
                    new once.
                </ChapterText>
            </Chapter>

            <Chapter shot="quests" title="The survival you know, with more to do" side="right">
                <ChapterText>You start by punching a tree, like everyone else. Then somebody shows you the notice board.</ChapterText>
                <ul className="space-y-4 pt-1 short:space-y-2">
                    {EXTRAS.map(({ block, name, text }) => (
                        <li key={name} className="flex items-center gap-4">
                            <BlockIcon block={block} size={44} className="shrink-0" />
                            <span>
                                <span className="block font-minecraft-seven text-[17px]">{name}</span>
                                <span className="block text-[15px] leading-snug text-white/75 short:text-[13px]">{text}</span>
                            </span>
                        </li>
                    ))}
                </ul>
            </Chapter>

            <Chapter shot="events" title="And then it gets dark">
                <ChapterText>
                    Ultra hardcore. Month-long build battles. A fishing weekend people took far too seriously. A raffle with giant spiders
                    in it. You don't have to be good at any of it, just turn up.
                </ChapterText>
                <EventOnShow />
                <p>
                    <Link to="/events" className="font-minecraft-seven text-[16px] underline underline-offset-4 hover:text-[#e2b8ff]">
                        All our events
                    </Link>
                </p>
            </Chapter>
        </>
    );
}

export { DayTour };
