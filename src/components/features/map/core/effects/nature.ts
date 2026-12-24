import type { EffectCode } from "@/components/features/map/core/effects/effect-code.ts";
import { MIST } from "@/components/features/map/core/effects/shared.ts";
import type { EffectId } from "@/components/features/map/lib/effects.ts";
import { spriteAt } from "@/components/features/map/lib/sprites.ts";

export const NATURE_CODE = {
    morningFog: {
        shared: MIST,
        ground: `
    // It lies on the water and creeps a little onto the land next to it
    vec2 around = vec2(38.0, 0.0);
    float damp = land.b;
    for (int i = 0; i < 4; i++) {
        damp += texture2D(uClimate, (ground + around) / CLIMATE_SIDE + 0.5).b;
        around = vec2(-around.y, around.x);
    }
    damp = smoothstep(0.4, 3.2, damp) * (1.0 - land.g);
    // Thin parts lift first
    if (damp > 0.0) result = over(result, vec3(0.92, 0.95, 1.0) * mix(uTint, vec3(1.0), 0.25), mist(0.35 + 0.4 * amount) * damp * inside * min(1.0, amount * 2.0) * 0.5);`,
    },
    rainbow: {
        functions: `
/** An arc over the land where the rain has just been. */
vec4 rainbow(vec4 lap, float scale) {
    vec2 at = floor(((ground_ - lap.xy) / scale - vec2(0.0, 130.0)) / 6.0) * 6.0 + 3.0;
    float reach = 390.0;
    float band = floor((reach - length(at)) / 7.0);
    if (at.y > 0.0 || band < 0.0 || band > 6.0) return vec4(0.0);
    vec3 colour = band < 1.0 ? vec3(1.0, 0.28, 0.26) : band < 2.0 ? vec3(1.0, 0.60, 0.22) : band < 3.0 ? vec3(1.0, 0.92, 0.36)
        : band < 4.0 ? vec3(0.40, 0.90, 0.42) : band < 5.0 ? vec3(0.32, 0.80, 0.96) : band < 6.0 ? vec3(0.36, 0.48, 1.0) : vec3(0.70, 0.42, 1.0);
    // Its feet dissolve into the air
    float feet = smoothstep(0.0, reach * 0.5, -at.y);
    float edge = band < 1.0 || band > 5.0 ? 0.65 : 1.0;
    return vec4(colour, feet * edge * smoothstep(0.0, 7.0, lap.z) * smoothstep(300.0, 285.0, lap.z));
}`,
        sky: `
    // Large enough to be seen again after zooming out
    vec4 arc = rainbow(uLapsRainbow[0], max(0.5, uLapsRainbow[1].x));
    result = over(result, arc.rgb, arc.a * amount * inside * 0.42);`,
    },
    fireflies: {
        functions: `
/** Each wanders around its own spot, and glows now and then. */
vec4 firefly(vec2 at) {
    vec2 meadow = floor(at / 58.0);
    float own = hash(meadow + 12.0);
    if (own > 0.55) return vec4(0.0);
    float t = uTime * (0.35 + own * 0.5) + own * 60.0;
    vec2 spot = 29.0 + vec2(sin(t) + 0.5 * sin(t * 2.3), cos(t * 0.8) + 0.4 * sin(t * 1.9)) * 11.0;
    vec2 from = floor((at - meadow * 58.0 - spot) / 2.0) * 2.0;
    float glow = pow(0.5 + 0.5 * sin(uTime * (0.8 + own) + own * 90.0), 2.0);
    vec4 light = vec4(vec3(0.55, 0.80, 0.18) * exp(-length(from) / 6.0) * glow * 0.5, 0.0);
    return over(light, vec3(0.93, 1.0, 0.52), step(max(abs(from.x), abs(from.y)), 0.5) * glow);
}`,
        ground: `
    // Over grass and in forests, and never where it's cold, dry or wet
    float home = (1.0 - land.r) * (1.0 - land.g) * (1.0 - smoothstep(0.1, 0.5, land.b));
    if (home > 0.0) {
        ANCHORED(flies, firefly)
        result = onTop(result, flies, home * amount * inside);
    }`,
    },
    petals: {
        functions: `
/** Pink and white petals that tumble down across the wind. */
vec4 petal(vec2 at) {
    vec4 seen = vec4(0.0);
    for (int i = 0; i < 2; i++) {
        float id = float(i);
        float apart = 61.0 + id * 22.0;
        vec2 falling = at - uTime * vec2(-8.0 - id * 4.0, 13.0 + id * 5.0) + id * 31.0;
        vec2 cell = floor(falling / apart);
        float own = hash(cell + id * 7.0);
        if (own > 0.5) continue;
        vec2 spot = 12.0 + (apart - 24.0) * vec2(hash(cell + 3.0), hash(cell + 8.0));
        spot.x += sin(uTime * (0.9 + own) + own * 50.0) * 8.0;
        vec2 from = floor((falling - cell * apart - spot) / 2.0);
        // It turns over: wide, then narrow
        float turn = step(0.5, fract(uTime * (0.7 + own * 0.6) + own * 13.0));
        float shape = turn > 0.5 ? step(abs(from.x), 1.0) * step(abs(from.y - 0.5), 0.6) : step(abs(from.x), 0.1) * step(abs(from.y), 1.0);
        seen = over(seen, mix(vec3(1.0, 0.62, 0.78), vec3(1.0, 0.90, 0.95), hash(cell + 21.0)) * uTint, shape);
    }
    return seen;
}`,
        sky: `
    ANCHORED(loose, petal)
    result = onTop(result, loose, amount * inside);`,
    },
    birds: {
        functions: `
/** Gulls that glide in wide circles, and beat their wings now and then. */
vec4 gulls(vec4 lap, vec2 at) {
    vec4 seen = vec4(0.0);
    float turning = lap.w < 0.5 ? 1.0 : -1.0;
    for (int i = 0; i < 5; i++) {
        float id = float(i);
        float own = hash(vec2(id, floor(lap.w * 997.0)));
        float reach = 120.0 + own * 95.0;
        float angle = turning * (lap.z * (0.13 + own * 0.03) + id * 0.75 + own);
        vec2 place = vec2(cos(angle), sin(angle) * 0.72) * reach;
        float flaps = step(0.55, fract(lap.z * 0.17 + own * 7.0));
        vec4 one = sprite(mix(${spriteAt("birdDown")}, ${spriteAt("birdUp")}, flaps * step(0.5, fract(lap.z * 2.4 + own))), (at - place) / 1.8 + 8.0);
        seen = mix(seen, one, one.a);
    }
    seen.a *= smoothstep(0.0, 2.5, lap.z) * smoothstep(60.0, 57.5, lap.z);
    return seen;
}`,
        sky: `
    if (uLapsBirds[0].z >= 0.0 && isNear(uLapsBirds[0].xy, 300.0)) {
        vec2 at = ground - uLapsBirds[0].xy;
        // Their shadow is on the ground, far below them
        result = over(result, vec3(0.0, 0.02, 0.06), gulls(uLapsBirds[0], at - vec2(28.0, 44.0)).a * amount * inside * 0.3);
        vec4 flying = gulls(uLapsBirds[0], at);
        result = over(result, flying.rgb * uTint, flying.a * amount * inside);
    }`,
    },
} satisfies Partial<Record<EffectId, EffectCode>>;
