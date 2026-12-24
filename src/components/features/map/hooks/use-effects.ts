import React from "react";

import type { Daylight } from "@/components/features/map/core/daylight.ts";
import type { useWeather } from "@/components/features/map/hooks/use-weather.ts";
import { dayOf } from "@/components/features/map/lib/days.ts";
import { EFFECT_IDS, effectOf, effectsAt, isEffect, type EffectId } from "@/components/features/map/lib/effects.ts";
import { beginningOf, previewOf, type PreviewId } from "@/components/features/map/lib/preview-events.ts";
import { SEASONS, SEASON_IDS, seasonOn, type SeasonId } from "@/components/features/map/lib/seasons.ts";
import type { Weather } from "@/components/features/map/lib/weather.ts";

const STORAGE_KEY = "everthorn-map-effects";
/** How often to look whether something begins or ends. */
const CHECK_MS = 15_000;

interface PickedEffects {
    /** Shows only the effects picked here, instead of today's. */
    isTesting: boolean;
    effects: EffectId[];
    season: SeasonId | null;
}

const NOTHING: PickedEffects = { isTesting: false, effects: [], season: null };

function savedEffects(): PickedEffects {
    try {
        const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "null");
        return {
            isTesting: saved?.isTesting === true,
            effects: Array.isArray(saved?.effects) ? saved.effects.filter(isEffect) : [],
            season: SEASON_IDS.find((id) => id === saved?.season) ?? null,
        };
    } catch {
        return NOTHING;
    }
}

/** An event being watched, and how it was before. */
interface Watched {
    id: PreviewId;
    /** How far its date is from today, in milliseconds. */
    ahead: number;
    before: { time: number; weather: Weather };
}

/**
 * The special effects on the map right now.
 *
 * TODO: Picking them and watching events are only for testing. Remove both along with the rest of the panel (see
 * `sky-picker.tsx`), and `preview-events.ts`.
 */
export function useEffects(daylight: Daylight, sky: ReturnType<typeof useWeather>) {
    const { weather, showsSky, setWeather } = sky;
    const [picked, setPicked] = React.useState(savedEffects);
    const [watched, setWatched] = React.useState<Watched | null>(null);
    const [checkedAt, setCheckedAt] = React.useState(() => Date.now());
    const ahead = watched?.ahead ?? 0;
    const event = watched && previewOf(watched.id);

    React.useEffect(() => {
        const timer = setInterval(() => setCheckedAt(Date.now()), CHECK_MS);
        return () => clearInterval(timer);
    }, []);
    React.useEffect(() => {
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(picked));
        } catch (error) {
            console.error(`Failed to save ${STORAGE_KEY}:`, error);
        }
    }, [picked]);

    const now = React.useMemo(() => new Date(checkedAt + ahead), [checkedAt, ahead]);
    const isTesting = picked.isTesting && !watched;
    const season = isTesting ? picked.season : seasonOn(now);
    React.useEffect(() => daylight.setTones(season ? SEASONS[season].lights : undefined), [daylight, season]);

    // Only a visitor who saw the rain end sees the rainbow, until the API says when it did
    const [dryAt, setDryAt] = React.useState<Date | null>(null);
    const last = React.useRef({ weather, watched });
    React.useEffect(() => {
        // An event that begins or ends changes the weather too, but then no rain has stopped
        if (watched !== last.current.watched) setDryAt(null);
        else if (weather !== last.current.weather) setDryAt(weather === "clear" ? new Date(Date.now() + ahead) : null);
        last.current = { weather, watched };
    }, [weather, watched, ahead]);
    const dryAfter = event?.dryAfter;
    React.useEffect(() => {
        if (!dryAfter) return;
        const timer = setTimeout(() => setWeather("clear"), dryAfter * 1000);
        return () => clearTimeout(timer);
        // `setWeather` is another function each time, and must not start the wait again
    }, [watched?.id, dryAfter]);

    // As one text, so the map only renders again when an effect comes or goes, and not with every bit of time
    const key = React.useSyncExternalStore(daylight.subscribe, () => {
        const active = isTesting
            ? picked.effects
            : effectsAt({ now, ticks: daylight.getTime(), weather, dryAt, server: event?.server, special: event?.special });
        return EFFECT_IDS.filter((id) => active.includes(id)).join();
    });
    const effects = React.useMemo(() => key.split(",").filter(isEffect), [key]);
    const needsTowns = effects.some((id) => effectOf(id).needsTowns);
    React.useEffect(() => {
        if (needsTowns) daylight.askForTowns();
    }, [daylight, needsTowns]);
    const mood = showsSky ? effects.map((id) => effectOf(id).mood).find(Boolean) : undefined;
    React.useEffect(() => daylight.setMood(mood), [daylight, mood]);

    /** Back to the time and weather from before the event. */
    const stopEvent = () => {
        if (!watched) return;
        daylight.run(0);
        daylight.setTime(watched.before.time);
        setWeather(watched.before.weather);
        setWatched(null);
    };

    return {
        effects,
        season,
        isTesting,
        watching: watched?.id ?? null,
        watch(id: PreviewId) {
            const time = daylight.getTime();
            const begins = beginningOf(id, dayOf(time));
            setWatched({ id, ahead: begins.now.getTime() - Date.now(), before: watched?.before ?? { time, weather } });
            setCheckedAt(Date.now());
            setWeather(begins.weather);
            daylight.setTime(begins.ticks);
            daylight.run(1);
        },
        stopEvent,
        /** Back to what today brings. */
        showToday() {
            stopEvent();
            setPicked(NOTHING);
        },
        toggleEffect(id: EffectId) {
            stopEvent();
            setPicked((current) => ({
                ...current,
                isTesting: true,
                effects: current.effects.includes(id) ? current.effects.filter((other) => other !== id) : [...current.effects, id],
            }));
        },
        pickSeason(id: SeasonId | null) {
            stopEvent();
            setPicked((current) => ({ ...current, isTesting: true, season: id }));
        },
    };
}
