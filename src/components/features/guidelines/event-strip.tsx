import { cn } from "@/lib/utils.ts";

/** What our events are about, with a picture from a past one. */
const KINDS = [
    { name: "Survive", picture: "survive", alt: "A steep mountain and floating islands on a UHC map" },
    { name: "Slay", picture: "slay", alt: "The dragon fight's altar in the End" },
    { name: "Build", picture: "build", alt: "A ruined temple on a hill, from a build battle" },
    { name: "Party", picture: "party", alt: "Members together at an anniversary festival" },
];

/** The kinds of events we have, as four slanted pictures from one edge of the panel to the other. `--slant` is how far each side leans. */
export function EventStrip() {
    return (
        <ul
            data-slot="event-strip"
            aria-label="Kinds of events"
            className="relative h-44 overflow-hidden [--slant:1.25rem] [--step:calc((100%+var(--slant))/4)] sm:h-60 sm:[--slant:3rem]"
        >
            {KINDS.map(({ name, picture, alt }, index) => (
                <li
                    key={name}
                    style={{ left: `calc(${index} * var(--step) - var(--slant))` }}
                    className="absolute inset-y-0 [--gap:3px] first:[--gap:0px] w-[calc(var(--step)+var(--slant))] [clip-path:polygon(calc(var(--slant)+var(--gap))_0,100%_0,calc(100%-var(--slant))_100%,var(--gap)_100%)]"
                >
                    <img src={`/guidelines/events/${picture}.webp`} alt={alt} width={640} height={520} loading="lazy" decoding="async" className="size-full object-cover" />
                    <span
                        className={cn(
                            "absolute inset-0 flex items-end justify-center bg-linear-to-t from-black/80 to-transparent to-50% pr-(--slant) pb-3 font-minecraft-ten text-[13px] leading-none text-white sm:pb-5 sm:text-xl",
                            index === 0 && "pl-(--slant)",
                        )}
                    >
                        {name}
                    </span>
                </li>
            ))}
        </ul>
    );
}
