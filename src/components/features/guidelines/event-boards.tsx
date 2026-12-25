import { Link } from "@tanstack/react-router";

import { events } from "@/config/events.ts";
import { useNow } from "@/hooks/use-now.ts";
import { isEventLive } from "@/lib/events.ts";
import { cn } from "@/lib/utils.ts";

const YEAR = 2026;

/** That year's four big events. One with a page on the site has its `slug`. */
const BOARDS = [
    { season: "February", title: "Fishing Bonanza", picture: "fishing-bonanza", slug: "fishing-bonanza", color: "bg-[#ee5a52]" },
    { season: "Spring", title: "The Mage's Machine", picture: "mages-machine", slug: null, color: "bg-[#62bf6f]" },
    { season: "Summer", title: "UHC 5: XXL Edition", picture: "uhc-5", slug: "uhc-5", color: "bg-[#efc043]" },
    { season: "Winter", title: "Santa's Workshop Storage Wars", picture: "storage-wars", slug: "storage-wars", color: "bg-[#7391f0]" },
];

const FRAME = "relative block border-4 border-t-[#b98352] border-r-[#6d4527] border-b-[#6d4527] border-l-[#a06c40] bg-[#4a2f1b] sm:border-5";

/** Whether an event has a board, which already says when it's on. */
export function hasBoard(slug: string): boolean {
    return BOARDS.some((board) => board.slug === slug);
}

/** The year's events on wooden boards in the grass, one for every season. The ground is where the rest of the chapter starts. */
export function EventBoards() {
    const now = new Date(useNow());

    return (
        <div data-slot="event-boards" className="border-b-0! bg-[color-mix(in_oklab,var(--tone)_25%,var(--background))] pt-1 md:pt-2">
            <p className="text-center font-minecraft-ten text-base md:text-lg">Our {YEAR} events</p>
            <ul className="grid grid-cols-2 gap-x-3 px-4 pt-3 sm:grid-cols-4 md:gap-x-4 md:px-6">
                {BOARDS.map(({ season, title, picture, slug, color }) => {
                    const event = slug && events.find((entry) => entry.slug === slug);
                    const board = (
                        <>
                            <span className={cn("block py-1 text-center font-minecraft-ten text-sm leading-5 text-black/65", color)}>{season}</span>
                            <img
                                src={`/guidelines/events/${picture}.webp`}
                                alt={title}
                                width={480}
                                height={320}
                                loading="lazy"
                                decoding="async"
                                className="aspect-3/2 w-full object-cover transition-[filter] group-hover/board:brightness-115"
                            />
                            {event && isEventLive(event, now) && (
                                <span className="absolute right-1 bottom-1 rounded-sm bg-emerald-300 px-1.5 text-xs leading-5 font-bold text-black">On now</span>
                            )}
                        </>
                    );
                    return (
                        <li key={season}>
                            {slug ? (
                                <Link to="/events/$slug" params={{ slug }} className={cn(FRAME, "group/board outline-none focus-visible:ring-2 focus-visible:ring-foreground")}>
                                    {board}
                                </Link>
                            ) : (
                                <div className={FRAME}>{board}</div>
                            )}
                            <span aria-hidden className="mx-auto flex h-4 w-3/5 justify-between sm:h-6">
                                <span className="w-2 border-r-3 border-[#6d4527] bg-[#a06c40]" />
                                <span className="w-2 border-r-3 border-[#6d4527] bg-[#a06c40]" />
                            </span>
                        </li>
                    );
                })}
            </ul>
            <div aria-hidden className="h-8 bg-[url(/guidelines/grass_side.png)] bg-size-[32px_32px] [image-rendering:pixelated]" />
        </div>
    );
}
