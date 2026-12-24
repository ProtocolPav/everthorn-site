import type { EffectCode } from "@/components/features/map/core/effects/effect-code.ts";
import { FLOCK, MIST } from "@/components/features/map/core/effects/shared.ts";
import type { EffectId } from "@/components/features/map/lib/effects.ts";
import { spriteAt } from "@/components/features/map/lib/sprites.ts";

/** Petals that tumble down across the wind. `share` of them are there. */
const PETALS = `
vec4 petals(vec2 px, float share) {
    vec4 seen = vec4(0.0);
    for (int i = 0; i < 2; i++) {
        float id = float(i);
        float apart = 46.0 + id * 17.0;
        vec2 falling = px - uTime * vec2(-9.0 - id * 5.0, 15.0 + id * 6.0) + id * 31.0;
        vec2 cell = floor(falling / apart);
        float own = hash(cell + id * 7.0);
        if (own > share) continue;
        vec2 spot = 12.0 + (apart - 24.0) * vec2(hash(cell + 3.0), hash(cell + 8.0));
        spot.x += sin(uTime * (0.9 + own) + own * 50.0) * 8.0;
        vec2 from = floor((falling - cell * apart - spot) / 2.0);
        // It turns over: wide, then narrow
        float turn = step(0.5, fract(uTime * (0.7 + own * 0.6) + own * 13.0));
        float shape = turn > 0.5 ? step(abs(from.x), 1.0) * step(abs(from.y - 0.5), 0.6) : step(abs(from.x), 0.1) * step(abs(from.y), 1.0);
        seen = mix(seen, vec4(mix(vec3(1.0, 0.66, 0.80), vec3(1.0, 0.86, 0.92), hash(cell + 21.0)), 1.0), shape);
    }
    return seen;
}`;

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
vec4 rainbow(vec4 lap) {
    vec2 at = floor(((ground_ - lap.xy) / uResolution - vec2(0.0, uSize.y * 0.2)) / 6.0) * 6.0 + 3.0;
    float reach = min(uSize.x * 0.42, uSize.y * 0.56);
    float band = floor((reach - length(at)) / 7.0);
    if (at.y > 0.0 || band < 0.0 || band > 6.0) return vec4(0.0);
    vec3 colour = band < 1.0 ? vec3(1.0, 0.28, 0.26) : band < 2.0 ? vec3(1.0, 0.60, 0.22) : band < 3.0 ? vec3(1.0, 0.92, 0.36)
        : band < 4.0 ? vec3(0.40, 0.90, 0.42) : band < 5.0 ? vec3(0.32, 0.80, 0.96) : band < 6.0 ? vec3(0.36, 0.48, 1.0) : vec3(0.70, 0.42, 1.0);
    // Its feet dissolve into the air
    float feet = smoothstep(0.0, reach * 0.5, -at.y);
    float edge = band < 1.0 || band > 5.0 ? 0.65 : 1.0;
    return vec4(colour, feet * edge * smoothstep(0.0, 7.0, lap.z) * smoothstep(66.0, 56.0, lap.z));
}`,
        sky: `
    vec4 arc = rainbow(uLapsRainbow[0]);
    result = over(result, arc.rgb, arc.a * amount * inside * 0.42);`,
    },
    fireflies: {
        ground: `
    // Over grass and in forests, and never where it's cold, dry or wet
    float home = (1.0 - land.r) * (1.0 - land.g) * (1.0 - smoothstep(0.1, 0.5, land.b));
    vec2 meadow = floor(moving / 58.0);
    float own = hash(meadow + 12.0);
    if (home > 0.0 && own < 0.55) {
        float t = uTime * (0.35 + own * 0.5) + own * 60.0;
        vec2 spot = 29.0 + vec2(sin(t) + 0.5 * sin(t * 2.3), cos(t * 0.8) + 0.4 * sin(t * 1.9)) * 11.0;
        vec2 from = floor((moving - meadow * 58.0 - spot) / 2.0) * 2.0;
        float glow = pow(0.5 + 0.5 * sin(uTime * (0.8 + own) + own * 90.0), 2.0);
        result.rgb += vec3(0.55, 0.80, 0.18) * exp(-length(from) / 6.0) * glow * 0.5 * home * amount * inside;
        result = over(result, vec3(0.93, 1.0, 0.52), step(max(abs(from.x), abs(from.y)), 0.5) * glow * home * amount * inside);
    }`,
    },
    petals: {
        shared: PETALS,
        sky: `
    float grove = clamp((1.0 - texture2D(uClimate, ground / CLIMATE_SIDE + 0.5).a) * 2.0, 0.0, 1.0);
    if (grove > 0.02) {
        vec4 petal = petals(moving, 0.75);
        result = over(result, petal.rgb * uTint, petal.a * smoothstep(0.0, 0.5, grove) * amount * inside);
    }`,
    },
    easterPetals: {
        shared: PETALS,
        sky: `
    vec4 loose = petals(moving + 400.0, 0.22);
    result = over(result, loose.rgb * uTint, loose.a * (1.0 - land.r) * (1.0 - land.g) * amount * inside);`,
    },
    birds: {
        shared: FLOCK,
        sky: `
    // Their shadow is on the ground, far below them
    ground_ = ground - vec2(26.0, 42.0) * uResolution;
    vec4 below = flock(uLapsBirds[0], 7.0, 1.0, 52.0, 19.0, 3.0, ${spriteAt("birdUp")}, ${spriteAt("birdDown")});
    ground_ = ground;
    result = over(result, vec3(0.0, 0.02, 0.06), below.a * amount * inside * 0.35);
    vec4 flying = flock(uLapsBirds[0], 7.0, 1.0, 52.0, 19.0, 3.0, ${spriteAt("birdUp")}, ${spriteAt("birdDown")});
    result = over(result, flying.rgb * uTint, flying.a * amount * inside);`,
    },
} satisfies Partial<Record<EffectId, EffectCode>>;
