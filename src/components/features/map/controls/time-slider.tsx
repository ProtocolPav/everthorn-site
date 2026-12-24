import { MoonIcon, SunIcon } from "@phosphor-icons/react";
import { Slider } from "radix-ui";

import type { Daylight } from "@/components/features/map/core/daylight.ts";
import { saveTime, useTime } from "@/components/features/map/hooks/use-daylight.ts";
import { DAY, clockTime, fromMidnight, sinceMidnight, skyAt } from "@/components/features/map/lib/daylight.ts";

/** Six minutes on the clock. */
const STEP = 100;

/** The sky through the day, from midnight to midnight. Half as strong as on the map, or noon would be plain white. */
const SKY = `linear-gradient(to right, ${Array.from({ length: 25 }, (_, hour) => {
    const [red, green, blue] = skyAt(fromMidnight((hour / 24) * DAY)).tint;
    // White is the light of the day. The sky itself is blue then
    const day = Math.max(0, (green - 200) / 55);
    return `rgb(${[red - 135 * day, green - 65 * day, blue].map(Math.round).join(" ")})`;
}).join(", ")})`;

/** The time of day, from midnight to midnight. The map follows while it's dragged. */
export function TimeSlider({ daylight }: { daylight: Daylight }) {
    const time = useTime(daylight);
    // The one this day started with. Dragging never changes the day
    const midnight = time - sinceMidnight(time);
    const Icon = skyAt(time).lights > 0.5 ? MoonIcon : SunIcon;

    return (
        <div data-slot="map-time-slider" className="flex h-8 items-center gap-2.5 rounded-lg bg-black/40 pr-2.5 pl-1">
            <Slider.Root
                min={0}
                max={DAY - STEP}
                step={STEP}
                value={[sinceMidnight(time)]}
                onValueChange={([ticks]) => daylight.setTime(midnight + ticks)}
                onValueCommit={([ticks]) => saveTime(midnight + ticks)}
                className="relative flex h-8 grow cursor-pointer touch-none items-center select-none"
            >
                <Slider.Track className="h-2 w-full rounded-full ring-1 ring-white/15" style={{ background: SKY }} />
                <Slider.Thumb
                    aria-label="Time of day"
                    aria-valuetext={clockTime(time)}
                    className="flex size-6 cursor-grab items-center justify-center rounded-full bg-white text-black shadow-md shadow-black/40 outline-none transition-[scale] duration-200 focus-visible:ring-2 focus-visible:ring-white/70 active:scale-110 active:cursor-grabbing motion-reduce:transition-none"
                >
                    {/* The icon changes while dragging, and a drag that started on it would stop then */}
                    <Icon weight="fill" className="pointer-events-none size-4" />
                </Slider.Thumb>
            </Slider.Root>
            <span aria-hidden className="w-9 text-right font-minecraft-seven text-xs leading-none text-white tabular-nums">
                {clockTime(time)}
            </span>
        </div>
    );
}
