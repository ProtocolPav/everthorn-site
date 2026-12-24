import React from "react";
import { CloudLightningIcon, CloudRainIcon, CloudSunIcon } from "@phosphor-icons/react";

import type { Daylight } from "@/components/features/map/core/daylight.ts";
import { saveTime, useTime } from "@/components/features/map/hooks/use-daylight.ts";
import type { useWeather } from "@/components/features/map/hooks/use-weather.ts";
import { DAY, timeOf } from "@/components/features/map/lib/daylight.ts";
import { cloudsOf, dayOf, moonPhase, nextDay } from "@/components/features/map/lib/days.ts";
import { cn } from "@/lib/utils";
import { TimeSlider } from "./time-slider";

export interface SkyPickerProps {
    daylight: Daylight;
    sky: ReturnType<typeof useWeather>;
}

const WEATHERS = [
    { id: "clear", name: "Clear", icon: CloudSunIcon },
    { id: "rain", name: "Rain", icon: CloudRainIcon },
    { id: "thunder", name: "Thunderstorm", icon: CloudLightningIcon },
] as const;

function SkyGroup({ className, ...props }: React.ComponentProps<"div">) {
    return <div role="group" className={cn("flex rounded-lg bg-black/40", className)} {...props} />;
}

function SkyButton({ name, className, ...props }: React.ComponentProps<"button"> & { name: string }) {
    return (
        <button
            type="button"
            aria-label={name}
            title={name}
            className={cn(
                "flex size-8 cursor-pointer touch-manipulation items-center justify-center rounded-lg text-white/75 outline-none transition-[background-color,color,scale] duration-200 hover:text-white active:scale-90 focus-visible:ring-2 focus-visible:ring-white/70 aria-pressed:bg-white aria-pressed:text-black motion-reduce:transition-none",
                className,
            )}
            {...props}
        />
    );
}

const PARTS = [
    { id: "showsSky", name: "Sky" },
    { id: "showsStars", name: "Stars" },
] as const;

const CLOUDS = { clear: "Clear", few: "Few clouds", cloudy: "Cloudy" };
const MOONS = ["Full", "Waning", "Half", "Thin", "New", "Thin", "Half", "Waxing"];

/** Each jumps to the next day like this. The moon ones go to its night, where it can be seen. */
const DAYS = [
    { name: "Clear", fits: (day: number) => cloudsOf(day) === "clear" },
    { name: "Few", fits: (day: number) => cloudsOf(day) === "few" },
    { name: "Cloudy", fits: (day: number) => cloudsOf(day) === "cloudy" },
    { name: "Full moon", label: "🌕", fits: (day: number) => moonPhase(day) === 0, time: 18000 },
    { name: "New moon", label: "🌑", fits: (day: number) => moonPhase(day) === 4, time: 18000 },
];

function TextButton({ className, ...props }: React.ComponentProps<"button">) {
    return (
        <button
            type="button"
            className={cn(
                "h-7 grow cursor-pointer touch-manipulation rounded-md bg-black/40 px-1.5 text-xs whitespace-nowrap text-white/75 outline-none hover:text-white focus-visible:ring-2 focus-visible:ring-white/70 aria-pressed:bg-white aria-pressed:text-black",
                className,
            )}
            {...props}
        />
    );
}

/**
 * For trying out every sky, not for visitors: any time and day, all kinds of days, and each part on or off.
 *
 * TODO: Remove all of it once the map gets the time and weather from the live world (requests 17 and 20 in
 * docs/api/nexuscore-requests.md), along with the saved choices in `use-daylight.ts` and `use-weather.ts`. Only a
 * button that hides the sky stays.
 */
export function SkyPicker({ daylight, sky }: SkyPickerProps) {
    const time = useTime(daylight);
    const day = dayOf(time);
    const goTo = (ticks: number) => {
        daylight.setTime(ticks);
        saveTime(ticks);
    };

    return (
        <div data-slot="map-sky-picker" className="mt-1 flex animate-in flex-col gap-1 fade-in-0 duration-200 motion-reduce:animate-none">
            <TimeSlider daylight={daylight} />
            <div className="flex items-center gap-1 text-xs text-white">
                <TextButton aria-label="Day before" disabled={day === 0} className="grow-0 px-2.5" onClick={() => goTo(time - DAY)}>−</TextButton>
                <input
                    type="number"
                    min={0}
                    aria-label="Day"
                    value={day}
                    onChange={({ target }) => target.value !== "" && goTo(Math.max(0, Math.floor(Number(target.value))) * DAY + timeOf(time))}
                    className="h-7 w-20 min-w-0 rounded-md bg-black/40 px-1.5 text-center tabular-nums outline-none focus-visible:ring-2 focus-visible:ring-white/70"
                />
                <TextButton aria-label="Day after" className="grow-0 px-2.5" onClick={() => goTo(time + DAY)}>+</TextButton>
                <span className="min-w-0 grow truncate text-right text-white/75">
                    {CLOUDS[cloudsOf(day)]} · {MOONS[moonPhase(day)]} moon
                </span>
            </div>
            <div role="group" aria-label="Next day with" className="flex flex-wrap gap-1">
                {DAYS.map(({ name, label, fits, time: at }) => (
                    <TextButton key={name} aria-label={name} title={`Next day: ${name}`} onClick={() => goTo(nextDay(day, fits) * DAY + (at ?? timeOf(time)))}>
                        {label ?? name}
                    </TextButton>
                ))}
            </div>
            <div className="flex justify-between">
                <SkyGroup aria-label="Weather">
                    {WEATHERS.map(({ id, name, icon: Icon }) => (
                        <SkyButton key={id} name={name} aria-pressed={sky.showsSky && sky.weather === id} onClick={() => sky.setWeather(id)}>
                            <Icon weight="fill" className="size-4.5" />
                        </SkyButton>
                    ))}
                </SkyGroup>
                <div role="group" aria-label="Shown" className="flex items-center gap-1">
                    {PARTS.map(({ id, name }) => (
                        <TextButton key={id} aria-pressed={sky[id]} onClick={() => sky.toggle(id)}>
                            {name}
                        </TextButton>
                    ))}
                </div>
            </div>
        </div>
    );
}
