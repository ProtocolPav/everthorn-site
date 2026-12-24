import React from "react";

import type { Daylight } from "@/components/features/map/core/daylight.ts";
import { useTime } from "@/components/features/map/hooks/use-daylight.ts";
import type { SavedSky } from "@/components/features/map/hooks/use-weather.ts";
import { EFFECT_IDS, effectOf, effectsAt, isEffect, type EffectId } from "@/components/features/map/lib/effects.ts";
import { SEASONS, SEASON_IDS, seasonOn, type SeasonId } from "@/components/features/map/lib/seasons.ts";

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

/**
 * The special effects on the map right now.
 *
 * TODO: Picking them is only for testing. Remove that along with the rest of the panel (see `sky-picker.tsx`).
 */
export function useEffects(daylight: Daylight, { weather, showsSky }: SavedSky) {
    const [picked, setPicked] = React.useState(savedEffects);
    const [now, setNow] = React.useState(() => new Date());
    const ticks = useTime(daylight);

    React.useEffect(() => {
        const timer = setInterval(() => setNow(new Date()), CHECK_MS);
        return () => clearInterval(timer);
    }, []);
    React.useEffect(() => {
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(picked));
        } catch (error) {
            console.error(`Failed to save ${STORAGE_KEY}:`, error);
        }
    }, [picked]);

    const season = picked.isTesting ? picked.season : seasonOn(now);
    React.useEffect(() => daylight.setTones(season ? SEASONS[season].lights : undefined), [daylight, season]);

    // Only a visitor who saw the rain end sees the rainbow, until the API says when it did
    const [dryAt, setDryAt] = React.useState<Date | null>(null);
    const lastWeather = React.useRef(weather);
    React.useEffect(() => {
        if (weather !== lastWeather.current) setDryAt(weather === "clear" ? new Date() : null);
        lastWeather.current = weather;
    }, [weather]);

    const active = picked.isTesting ? picked.effects : effectsAt({ now, ticks, weather, dryAt });
    // The same ones stay the same list, so the sky only hears of real changes
    const key = EFFECT_IDS.filter((id) => active.includes(id)).join();
    const effects = React.useMemo(() => key.split(",").filter(isEffect), [key]);
    const needsTowns = effects.some((id) => effectOf(id).needsTowns);
    React.useEffect(() => {
        if (needsTowns) daylight.askForTowns();
    }, [daylight, needsTowns]);
    const mood = showsSky ? effects.map((id) => effectOf(id).mood).find(Boolean) : undefined;
    React.useEffect(() => daylight.setMood(mood), [daylight, mood]);

    return {
        effects,
        season,
        isTesting: picked.isTesting,
        /** Back to what today brings. */
        showToday: () => setPicked(NOTHING),
        toggleEffect: (id: EffectId) =>
            setPicked((current) => ({
                ...current,
                isTesting: true,
                effects: current.effects.includes(id) ? current.effects.filter((other) => other !== id) : [...current.effects, id],
            })),
        pickSeason: (id: SeasonId | null) => setPicked((current) => ({ ...current, isTesting: true, season: id })),
    };
}
