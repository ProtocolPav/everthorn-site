import React from "react";
import { CloudLightningIcon, CloudRainIcon, CloudSunIcon } from "@phosphor-icons/react";

import { useBaseMap } from "@/components/features/map/core/base-map-context.ts";
import { EditorPanel } from "@/components/features/map/editor/editor-parts.tsx";
import { useTime } from "@/components/features/map/hooks/use-daylight.ts";
import type { MapSky } from "@/components/features/map/hooks/use-sky.ts";
import { DAY, timeOf } from "@/components/features/map/lib/daylight.ts";
import { EFFECT_IDS, effectOf, isTimeFor, type EffectId } from "@/components/features/map/lib/effects.ts";
import { PREVIEW_IDS, previewOf } from "@/components/features/map/lib/preview-events.ts";
import { SEASONS, SEASON_IDS } from "@/components/features/map/lib/seasons.ts";
import { cloudsOf, dayOf, moonPhase, nextDay } from "@/components/features/map/lib/days.ts";
import { cn } from "@/lib/utils";
import { TimeSlider } from "./time-slider";

interface EffectsProps {
    effects: MapSky["effects"];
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

/** Some can only be seen from close up or from far away. */
function zoomHint(id: EffectId) {
    const { zoom } = effectOf(id);
    if (!zoom) return undefined;
    return zoom[1] <= 2.5 ? "zoom in" : zoom[0] >= 1 ? "zoom out" : undefined;
}

const PACES = [
    { pace: 0, label: "❚❚", name: "Stop the clock" },
    { pace: 1, label: "1×", name: "As fast as in the game" },
    { pace: 4, label: "4×", name: "4 times as fast" },
    { pace: 16, label: "16×", name: "16 times as fast" },
];

const TABS = [
    { id: "events", name: "Events" },
    { id: "effects", name: "Single effects" },
] as const;

const EVENT_GROUPS = [...new Set(PREVIEW_IDS.map((id) => previewOf(id).group))];

/** Whole events, as visitors will see them. */
function EventPanel({ effects, isLive }: EffectsProps & { isLive: boolean }) {
    return (
        <div role="tabpanel" className="flex flex-col gap-1">
            <TextButton className="shrink-0" aria-pressed={isLive} onClick={effects.showToday}>
                Live, as visitors see it
            </TextButton>
            {EVENT_GROUPS.map((group) => (
                <div key={group} role="group" aria-label={group} className="flex flex-wrap gap-1">
                    <span className="w-full px-0.5 pt-1 text-xs text-white/60">{group}</span>
                    {PREVIEW_IDS.filter((id) => previewOf(id).group === group).map((id) => (
                        <TextButton key={id} aria-pressed={effects.watching === id} onClick={() => (effects.watching === id ? effects.showToday() : effects.watch(id))}>
                            {previewOf(id).name}
                        </TextButton>
                    ))}
                </div>
            ))}
        </div>
    );
}

/** One button for each effect. */
function EffectPanel({ effects, onTry }: EffectsProps & { onTry: (id: EffectId) => void }) {
    return (
        <div role="tabpanel" className="flex flex-wrap gap-1">
            {SEASON_IDS.filter((id) => SEASONS[id].lights).map((id) => (
                <TextButton key={id} aria-pressed={effects.isTesting && effects.season === id} onClick={() => effects.pickSeason(effects.season === id ? null : id)}>
                    {SEASONS[id].name} lights
                </TextButton>
            ))}
            {EFFECT_IDS.map((id) => (
                <TextButton key={id} aria-pressed={effects.isTesting && effects.effects.includes(id)} title={zoomHint(id)} onClick={() => onTry(id)}>
                    {effectOf(id).name}
                    {zoomHint(id) && " 🔍"}
                </TextButton>
            ))}
        </div>
    );
}

/**
 * Tries out every sky: whole events, single effects, and any time, day and weather. Nobody else sees it, and leaving the
 * mode brings back plain daylight.
 */
export function SkyPanel() {
    const { sky, layer, showLayer } = useBaseMap();
    return (
        <div className="@container pointer-events-none absolute inset-0 z-10">
            <EditorPanel
                role="region"
                aria-label="Sky"
                className="pointer-events-auto absolute inset-x-2.5 bottom-2.5 max-h-[45%] flex-col overflow-y-auto overscroll-contain bg-background/75 [scrollbar-color:rgb(255_255_255/0.3)_transparent] [scrollbar-width:thin] shadow-xl @xl:top-[118px] @xl:right-auto @xl:bottom-auto @xl:max-h-[calc(100%-128px)] @xl:w-[280px] @4xl:top-[64px] @4xl:max-h-[calc(100%-74px)]"
            >
                {layer.id === "overworld" ? (
                    <SkyControls {...sky} />
                ) : (
                    <TextButton className="h-9 shrink-0" onClick={() => showLayer("overworld")}>
                        Only the Overworld has a sky. Go there
                    </TextButton>
                )}
            </EditorPanel>
        </div>
    );
}

function SkyControls({ daylight, weather, setWeather, effects }: MapSky) {
    const time = useTime(daylight);
    const pace = React.useSyncExternalStore(daylight.subscribe, daylight.getPace, daylight.getPace);
    const [tab, setTab] = React.useState<(typeof TABS)[number]["id"]>("events");
    const day = dayOf(time);
    const goTo = (ticks: number) => {
        // The live time would come right back
        if (daylight.isLive) daylight.run(0);
        daylight.setTime(ticks);
    };

    const tryEffect = (id: EffectId) => {
        effects.toggleEffect(id);
        if (effects.isTesting && effects.effects.includes(id)) return;
        // It shows at once, at a time that suits it
        daylight.run(0);
        if (!isTimeFor(id, time)) goTo(day * DAY + effectOf(id).tryAt);
    };

    return (
        <div className="flex flex-col gap-1">
            <TimeSlider daylight={daylight} onPick={goTo} />
            <div role="group" aria-label="Clock" className="flex gap-1">
                {PACES.map(({ pace: one, label, name }) => (
                    <TextButton key={one} aria-label={name} title={name} aria-pressed={pace === one} onClick={() => daylight.run(one)}>
                        {label}
                    </TextButton>
                ))}
            </div>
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
            <div className="flex">
                <SkyGroup aria-label="Weather">
                    {WEATHERS.map(({ id, name, icon: Icon }) => (
                        <SkyButton key={id} name={name} aria-pressed={weather === id} onClick={() => setWeather(id)}>
                            <Icon weight="fill" className="size-4.5" />
                        </SkyButton>
                    ))}
                </SkyGroup>
            </div>
            <div role="tablist" aria-label="What to try" className="mt-1 flex gap-1">
                {TABS.map(({ id, name }) => (
                    <TextButton key={id} role="tab" aria-selected={tab === id} aria-pressed={undefined} onClick={() => setTab(id)} className="aria-selected:bg-white/25 aria-selected:text-white">
                        {name}
                    </TextButton>
                ))}
            </div>
            {tab === "events" ? <EventPanel effects={effects} isLive={daylight.isLive && !effects.isTesting} /> : <EffectPanel effects={effects} onTry={tryEffect} />}
            <p className="px-0.5 text-xs text-pretty text-white/75">
                On now: {effects.effects.map((id) => effectOf(id).name + (zoomHint(id) ? ` (${zoomHint(id)})` : "")).join(", ") || "nothing special"}
            </p>
        </div>
    );
}
