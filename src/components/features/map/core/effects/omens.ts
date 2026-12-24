import type { EffectCode } from "@/components/features/map/core/effects/effect-code.ts";
import { EYES, MIST, MOTES } from "@/components/features/map/core/effects/shared.ts";
import type { EffectId } from "@/components/features/map/lib/effects.ts";
import { ECLIPSE } from "@/components/features/map/lib/paths.ts";

/** The two that change the whole world. Nobody should have to be told that something is going on. */
export const OMEN_CODE = {
    bloodMoon: {
        shared: `${MIST}
${EYES}
${MOTES}`,
        functions: `
/** Embers that rise all over the land, and eyes that are only seen in the dark. */
vec4 embers(vec2 at) { return vec4(motes(at, 47.0, 17.0, 0.4, 0.0), eyes(at, 0.4), 0.0, 0.0); }`,
        cloud: `
    // Black clouds with burning edges
    float rim = (1.0 - smoothstep(0.0, 0.045, puff.above)) * (1.0 - puff.wall);
    colour = mix(colour, mix(vec3(0.09, 0.0, 0.02), vec3(0.95, 0.12, 0.08), rim), amount * 0.85);`,
        ground: `
    // The sea turns to blood, with slow waves of light
    float wave = texture2D(uNoise, (ground * 1.3 + uTime * vec2(9.0, 5.0)) / REPEAT).g;
    result = over(result, mix(vec3(0.20, 0.0, 0.02), vec3(0.52, 0.03, 0.04), smoothstep(0.45, 0.75, wave)), land.b * 0.62 * amount * inside);
    // The lights in the towns flicker, each part of them by itself
    float lamp = hash(floor(ground / 32.0) + 40.0);
    float unrest = 0.5 + 0.5 * sin(uTime * (1.1 + lamp) + lamp * 60.0) * sin(uTime * 0.7 + lamp * 25.0);
    result = over(result, vec3(0.10, 0.0, 0.0), smoothstep(0.05, 0.4, town) * unrest * 0.5 * amount * inside);
    result = over(result, vec3(0.62, 0.06, 0.03), smoothstep(0.02, 0.3, town) * 0.36 * amount * inside);
    result = over(result, vec3(0.62, 0.05, 0.06), mist(0.5) * 0.30 * amount * inside);`,
        sky: `
    ANCHORED(ember, embers)
    // Something looks back from the dark
    result = over(result, vec3(1.0, 0.16, 0.10), ember.y * (1.0 - smoothstep(0.02, 0.15, town)) * (1.0 - step(0.5, land.b)) * amount * inside);
    result = over(result, vec3(1.0, 0.34, 0.14), ember.x * amount * inside);`,
    },
    solarEclipse: {
        sky: `
    vec4 lap = uLapsSolarEclipse[0];
    if (lap.z >= 0.0) {
        // The shadow of the moon is this large, and crosses the whole world
        float reach = ${ECLIPSE.reach.toFixed(1)};
        // In steps, like everything made of blocks
        float grain = max(6.0, uResolution * 3.0);
        vec2 at = (floor((ground - lap.xy) / grain) + 0.5) * grain;
        float away = length(at);
        float come = 1.0 - smoothstep(0.75, 1.0, abs(lap.z / ${(ECLIPSE.seconds / 2).toFixed(1)} - 1.0));
        float dark = 1.0 - smoothstep(reach - 60.0, reach, away);
        float lamps = smoothstep(0.05, 0.6, town);
        // All of the day gets dim, and night is inside
        vec4 night = vec4(0.0);
        night = over(night, mix(vec3(0.05, 0.05, 0.13), vec3(0.32, 0.16, 0.03), lamps * dark), mix(0.38 * come, 0.86 - 0.42 * lamps, dark) * amount * inside);
        night.rgb += vec3(1.0, 0.62, 0.26) * lamps * dark * 0.16 * amount * inside;
        // The ring of the sun around it, with rays that stream outwards
        float beyond = away - reach + 16.0;
        float turn = atan(at.y, at.x) / 6.28318;
        float ray = texture2D(uNoise, vec2(turn * 1.0 + 0.5, uTime * 0.0012)).r * 0.6 + texture2D(uNoise, vec2(turn * 3.0, 0.4 - uTime * 0.002)).g * 0.4;
        float corona = step(0.0, beyond) * exp(-beyond / (25.0 + 190.0 * ray * ray));
        float ring = 1.0 - smoothstep(0.0, 10.0 + uResolution * 4.0, abs(beyond - 8.0));
        night.rgb += (vec3(1.0, 0.66, 0.28) * corona * 0.55 + vec3(1.0, 0.95, 0.80) * ring * 0.75) * amount * inside;
        result = night + result * (1.0 - night.a);
    }`,
    },
} satisfies Partial<Record<EffectId, EffectCode>>;
