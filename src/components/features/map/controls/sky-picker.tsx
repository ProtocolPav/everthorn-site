import React from "react";
import { CloudLightningIcon, CloudRainIcon, CloudSlashIcon, CloudSunIcon, MoonIcon, SunHorizonIcon, SunIcon } from "@phosphor-icons/react";

import type { TimeOfDay } from "@/components/features/map/lib/daylight.ts";
import type { Weather } from "@/components/features/map/lib/weather.ts";
import { cn } from "@/lib/utils";

export interface SkyPickerProps {
    time: TimeOfDay;
    set_time: (time: TimeOfDay) => void;
    weather: Weather;
    set_weather: (weather: Weather) => void;
    shows_sky: boolean;
    toggle_sky: () => void;
}

const TIMES = [
    { id: "day", name: "Day", icon: SunIcon },
    { id: "dusk", name: "Dusk", icon: SunHorizonIcon },
    { id: "night", name: "Night", icon: MoonIcon },
] as const;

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

/**
 * Every time and weather is one press away.
 *
 * TODO: Temporary. Remove the times and weathers once the map gets them from the live world (requests 17 and 20 in
 * docs/api/nexuscore-requests.md), along with the saved choices in `use-daylight.ts` and `use-weather.ts`. The
 * button that hides the sky stays.
 */
export function SkyPicker({ time, set_time, weather, set_weather, shows_sky, toggle_sky }: SkyPickerProps) {
    return (
        <div data-slot="map-sky-picker" className="mt-1 flex animate-in justify-between fade-in-0 duration-200 motion-reduce:animate-none">
            <SkyGroup aria-label="Time of day">
                {TIMES.map(({ id, name, icon: Icon }) => (
                    <SkyButton key={id} name={name} aria-pressed={time === id} onClick={() => set_time(id)}>
                        <Icon weight="fill" className="size-4.5" />
                    </SkyButton>
                ))}
            </SkyGroup>
            <SkyGroup aria-label="Weather">
                {WEATHERS.map(({ id, name, icon: Icon }) => (
                    <SkyButton key={id} name={name} aria-pressed={shows_sky && weather === id} onClick={() => set_weather(id)}>
                        <Icon weight="fill" className="size-4.5" />
                    </SkyButton>
                ))}
            </SkyGroup>
            <SkyGroup>
                <SkyButton name="Hide clouds and weather" aria-pressed={!shows_sky} onClick={toggle_sky}>
                    <CloudSlashIcon weight="fill" className="size-4.5" />
                </SkyButton>
            </SkyGroup>
        </div>
    );
}
