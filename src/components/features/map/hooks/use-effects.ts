import React from "react";

import type { Daylight } from "@/components/features/map/core/daylight.ts";
import { liveTicks } from "@/components/features/map/hooks/use-daylight.ts";
import { dayOf } from "@/components/features/map/lib/days.ts";
import { EFFECT_IDS, effectOf, effectsAt, isEffect, type EffectId } from "@/components/features/map/lib/effects.ts";
import { beginningOf, previewOf, type PreviewId } from "@/components/features/map/lib/preview-events.ts";
import { SEASONS, seasonOn, type SeasonId } from "@/components/features/map/lib/seasons.ts";
import type { Weather } from "@/components/features/map/lib/weather.ts";

/** How often to look whether something begins or ends. */
const CHECK_MS = 15_000;

interface PickedEffects {
    /** Shows only the effects picked here, instead of today's. */
    isTesting: boolean;
    effects: EffectId[];
    season: SeasonId | null;
}

const NOTHING: PickedEffects = { isTesting: false, effects: [], season: null };

/** An event being watched. */
interface Watched {
    id: PreviewId;
    /** How far its date is from today, in milliseconds. */
    ahead: number;
}

export interface EffectOptions {
    weather: Weather;
    setWeather: (weather: Weather) => void;
    /** Whether any of the sky is shown. Without it there are no effects. */
    showsSky: boolean;
}

/**
 * The special effects on the map right now: today's, or in the Map Editor also picked ones and whole events. Only
 * staff see what's picked there.
 */
export function useEffects(daylight: Daylight, { weather, setWeather, showsSky }: EffectOptions) {
    const [picked, setPicked] = React.useState(NOTHING);
    const [watched, setWatched] = React.useState<Watched | null>(null);
    const [checkedAt, setCheckedAt] = React.useState(() => Date.now());
    const ahead = watched?.ahead ?? 0;
    const event = watched && previewOf(watched.id);

    React.useEffect(() => {
        const timer = setInterval(() => setCheckedAt(Date.now()), CHECK_MS);
        return () => clearInterval(timer);
    }, []);
    const now = React.useMemo(() => new Date(checkedAt + ahead), [checkedAt, ahead]);
    const isTesting = picked.isTesting && !watched;
    const season = !showsSky ? null : isTesting ? picked.season : seasonOn(now);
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
        if (!showsSky) return "";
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
    const mood = effects.map((id) => effectOf(id).mood).find(Boolean);
    React.useEffect(() => daylight.setMood(mood), [daylight, mood]);

    /** Back to the live world: its time, and what today brings. */
    const showToday = () => {
        setWatched(null);
        setPicked(NOTHING);
        setWeather("clear");
        daylight.run(1, liveTicks);
    };

    return {
        effects,
        season,
        isTesting,
        watching: watched?.id ?? null,
        showToday,
        watch(id: PreviewId) {
            const begins = beginningOf(id, dayOf(daylight.getTime()));
            setWatched({ id, ahead: begins.now.getTime() - Date.now() });
            setCheckedAt(Date.now());
            setWeather(begins.weather);
            daylight.setTime(begins.ticks);
            daylight.run(1);
        },
        toggleEffect(id: EffectId) {
            setWatched(null);
            setPicked((current) => ({
                ...current,
                isTesting: true,
                effects: current.effects.includes(id) ? current.effects.filter((other) => other !== id) : [...current.effects, id],
            }));
        },
        pickSeason(id: SeasonId | null) {
            setWatched(null);
            setPicked((current) => ({ ...current, isTesting: true, season: id }));
        },
    };
}
