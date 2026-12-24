import React from "react";
import Layer from "ol/layer/Layer";
import { useOL } from "rlayers";

import { BORDER_LOOKS } from "@/components/features/map/config/border-looks.ts";
import { Atmosphere, type Scene } from "@/components/features/map/core/atmosphere.ts";
import type { Daylight } from "@/components/features/map/core/daylight.ts";
import { MAP_LAYER_Z } from "@/components/features/map/core/layer-order.ts";
import type { SavedSky } from "@/components/features/map/hooks/use-weather.ts";
import type { EffectId } from "@/components/features/map/lib/effects.ts";
import { coverAt } from "@/components/features/map/lib/days.ts";
import { NO_WEATHER, WEATHER_LOOKS } from "@/components/features/map/lib/weather.ts";

/** How much of the sky has clouds when they show off their colours. */
const PARTY_COVER = 0.42;

interface AtmosphereLayerProps {
    /** The map layer that can be seen. */
    layer: string;
    /** Blocks from spawn to the world border. Undefined until it's known. */
    border: number | undefined;
    /** The weather, and what to show of it. The border is always there. */
    sky: SavedSky;
    daylight: Daylight;
    effects: readonly EffectId[];
}

/** The sky over the ground, and under the pins. Only the Overworld has weather, but every world has a border. */
export function AtmosphereLayer({ layer, border, sky: { weather, showsSky }, daylight, effects }: AtmosphereLayerProps) {
    const { map } = useOL();
    // In small steps, so it doesn't change with every tick. The sky flows from one to the next
    const cover = React.useSyncExternalStore(
        daylight.subscribe,
        () => Math.round(coverAt(daylight.getTime()) * 100) / 100,
        () => 0,
    );
    const scene = React.useMemo<Scene>(() => {
        const hasSky = showsSky && layer === "overworld";
        return {
            material: BORDER_LOOKS[layer] ?? BORDER_LOOKS.overworld,
            radius: border,
            // Without rain, each day has its own clouds. A party needs some
            look: !hasSky
                ? NO_WEATHER
                : weather === "clear"
                  ? { ...WEATHER_LOOKS.clear, cover: effects.includes("partyParrot") ? Math.max(cover, PARTY_COVER) : cover }
                  : WEATHER_LOOKS[weather],
            thunder: hasSky && weather === "thunder",
            effects: hasSky ? effects : [],
        };
    }, [layer, border, weather, showsSky, cover, effects]);

    const latestScene = React.useRef(scene);
    const atmosphere = React.useRef<Atmosphere | null>(null);
    React.useEffect(() => {
        latestScene.current = scene;
        atmosphere.current?.show(scene);
    }, [scene]);

    React.useEffect(() => {
        const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        const sky = new Atmosphere(latestScene.current, still, daylight);
        atmosphere.current = sky;
        const layer = new Layer({ zIndex: MAP_LAYER_Z.atmosphere, render: (frameState) => frameState && sky.render(frameState) });
        map.addLayer(layer);

        const viewport = map.getViewport();
        // A second finger only helps to zoom
        const handlePoint = (event: PointerEvent) => {
            if (event.isPrimary) sky.pointAt(map.getEventPixel(event), event.pointerType !== "mouse");
        };
        const handleGone = (event: PointerEvent) => {
            if (event.isPrimary && (event.type !== "pointerup" || event.pointerType !== "mouse")) sky.stopPointing();
        };
        const points = ["pointerdown", "pointermove"] as const;
        const gone = ["pointerup", "pointercancel", "pointerleave"] as const;
        points.forEach((type) => viewport?.addEventListener(type, handlePoint));
        gone.forEach((type) => viewport?.addEventListener(type, handleGone));
        return () => {
            points.forEach((type) => viewport?.removeEventListener(type, handlePoint));
            gone.forEach((type) => viewport?.removeEventListener(type, handleGone));
            map.removeLayer(layer);
            sky.dispose();
            atmosphere.current = null;
        };
    }, [map, daylight]);

    return null;
}
