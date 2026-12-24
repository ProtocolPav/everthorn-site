import type { EffectCode } from "@/components/features/map/core/effects/effect-code.ts";
import { FLOCK, MIST } from "@/components/features/map/core/effects/shared.ts";
import type { EffectId } from "@/components/features/map/lib/effects.ts";
import { spriteAt } from "@/components/features/map/lib/sprites.ts";

export const SEASON_CODE = {
    bats: {
        shared: FLOCK,
        sky: `
    for (int i = 0; i < 2; i++) {
        vec4 lap = uLapsBats[i];
        // They flutter: up and down, and never straight
        vec4 bats = flock(lap, 5.0, 2.0, 150.0, 34.0, 9.0, ${spriteAt("batUp")}, ${spriteAt("batDown")});
        result = over(result, bats.rgb, bats.a * amount * 0.9);
    }`,
    },
    purpleFog: {
        shared: MIST,
        ground: `
    result = over(result, vec3(0.42, 0.22, 0.62), mist(0.52) * inside * amount * 0.34);`,
    },
    sleigh: {
        functions: `
/** The shadow of a sleigh and its two reindeer, and the gold dust they leave behind. */
vec4 sleigh(vec4 lap) {
    vec2 at = (ground_ - lap.xy) / uResolution;
    float facing = lap.w < 0.5 ? 1.0 : -1.0;
    at.x *= facing;
    // Slowly up and down, as if it hung from the sky
    vec2 ahead = vec2((lap.z - 9.0) * 115.0, -40.0 + sin(lap.z * 0.7) * 26.0);
    vec2 from = at - ahead;
    float step_ = mod(floor(lap.z * 5.0), 2.0);
    float shape = sprite(${spriteAt("sleigh")}, from / 4.0 + 8.0).a;
    shape = max(shape, sprite(mix(${spriteAt("reindeerA")}, ${spriteAt("reindeerB")}, step_), (from - vec2(66.0, 0.0)) / 3.0 + 8.0).a);
    shape = max(shape, sprite(mix(${spriteAt("reindeerB")}, ${spriteAt("reindeerA")}, step_), (from - vec2(116.0, -3.0)) / 3.0 + 8.0).a);
    vec2 cell = floor(at / 14.0);
    float behind = (ahead.x - 30.0 - at.x) / 330.0;
    float wave = -40.0 + sin((lap.z - behind * 330.0 / 115.0) * 0.7) * 26.0;
    float own = hash(cell + floor(lap.w * 90.0));
    vec2 speck = at - cell * 14.0 - 4.0 - floor(own * 6.0);
    float dust = step(0.0, behind) * max(0.0, 1.0 - behind) * step(abs(cell.y * 14.0 + 7.0 - wave - behind * 26.0), 13.0 + behind * 26.0);
    dust *= step(0.45, own) * plus(speck, step(0.8, own)) * (0.55 + 0.45 * sin(uTime * 3.0 + own * 40.0));
    // Its lantern shines on the ground below, or nobody would see a shadow at night
    float lantern = exp(-length((from - vec2(58.0, 0.0)) * vec2(0.6, 1.0)) / 48.0);
    return vec4(shape, dust, lantern, 0.0);
}`,
        sky: `
    if (uLapsSleigh[0].z >= 0.0) {
        vec4 seen = sleigh(uLapsSleigh[0]);
        result.rgb += vec3(1.0, 0.74, 0.36) * seen.z * amount * 0.4;
        result = over(result, vec3(0.01, 0.01, 0.04), seen.x * amount * 0.85);
        result = over(result, vec3(1.0, 0.84, 0.46), seen.y * amount);
    }`,
    },
    pastelClouds: {
        cloud: `
    // Pink, yellow, mint and blue, flowing into each other
    vec3 pastel = 0.86 + 0.14 * cos(6.28 * (dot(puff.ground, vec2(0.00045, 0.0006)) + vec3(0.0, 0.33, 0.67)));
    colour = mix(colour, colour * pastel * 1.04, amount * (1.0 - puff.wall * 0.5));`,
    },
    eggs: {
        ground: `
    // A few in the grass, always in the same places
    vec2 nest = floor(ground / 140.0);
    float own = hash(nest + 3.0);
    if (own < 0.3 && land.b < 0.3 && land.g < 0.5) {
        vec2 from = floor((ground - nest * 140.0 - 20.0 - floor(vec2(hash(nest + 9.0), hash(nest + 17.0)) * 100.0)) * 2.0);
        float width = from.y < -2.0 ? 2.0 : from.y < 3.0 ? 3.0 : 2.0;
        float egg = step(abs(from.x + 0.5), width) * step(abs(from.y + 0.5), 4.0);
        vec3 shell = 0.72 + 0.28 * cos(6.28 * (own * 9.0 + vec3(0.0, 0.33, 0.67)));
        float band = step(abs(from.y + 0.5), 1.0);
        result = over(result, vec3(0.0), step(abs(from.x + 0.5), 3.0) * step(abs(from.y - 4.0), 0.5) * 0.35 * amount);
        result = over(result, mix(shell, vec3(1.0), band * 0.8 + 0.2 * step(from.x, -1.5)) * mix(uTint, vec3(1.0), 0.3), egg * amount);
    }`,
    },
} satisfies Partial<Record<EffectId, EffectCode>>;
