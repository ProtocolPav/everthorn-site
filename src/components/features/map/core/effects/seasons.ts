import type { EffectCode } from "@/components/features/map/core/effects/effect-code.ts";
import { FLOCK, MIST } from "@/components/features/map/core/effects/shared.ts";
import type { EffectId } from "@/components/features/map/lib/effects.ts";
import { SLEIGH } from "@/components/features/map/lib/paths.ts";
import { spriteAt } from "@/components/features/map/lib/sprites.ts";

export const SEASON_CODE = {
    bats: {
        shared: FLOCK,
        sky: `
    // They flutter: up and down, and never straight
    if (isNear(uLapsBats[0].xy + vec2(flownBy(uLapsBats[0], 26.0, 42.0), 0.0), 240.0)) {
        vec4 bats = flock(uLapsBats[0], 26.0, 3.0, 3.2, 42.0, 60.0, 14.0, ${spriteAt("batUp")}, ${spriteAt("batDown")});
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
const float SLEIGH_SIZE = 2.4;

/** The shadow of a sleigh and its two reindeer, the gold dust they leave behind, and the light of its lantern. */
vec3 sleigh(vec4 lap) {
    float facing = lap.w < 0.5 ? 1.0 : -1.0;
    // Its size in blocks
    vec2 from = (ground_ - lap.xy) / SLEIGH_SIZE;
    from.x *= facing;
    float step_ = mod(floor(lap.z * 4.0), 2.0);
    float shape = sprite(${spriteAt("sleigh")}, from / 4.0 + 8.0).a;
    shape = max(shape, sprite(mix(${spriteAt("reindeerA")}, ${spriteAt("reindeerB")}, step_), (from - vec2(66.0, 0.0)) / 3.0 + 8.0).a);
    shape = max(shape, sprite(mix(${spriteAt("reindeerB")}, ${spriteAt("reindeerA")}, step_), (from - vec2(116.0, -3.0)) / 3.0 + 8.0).a);
    // The dust stays on the way it came
    float behind = (-from.x - 30.0) / 330.0;
    float dust = 0.0;
    if (behind > 0.0 && behind < 1.0) {
        float way = ${SLEIGH.wave.toFixed(1)} * (sin(ground_.x / ${SLEIGH.bend.toFixed(1)}) - sin(lap.x / ${SLEIGH.bend.toFixed(1)})) / SLEIGH_SIZE;
        vec2 at = ground_ / SLEIGH_SIZE;
        vec2 cell = floor(at / 14.0);
        float own = hash(cell);
        dust = (1.0 - behind) * step(abs(from.y - way - behind * 26.0), 13.0 + behind * 26.0);
        dust *= step(0.45, own) * plus(at - cell * 14.0 - 4.0 - floor(own * 6.0), step(0.8, own)) * (0.55 + 0.45 * sin(uTime * 3.0 + own * 40.0));
    }
    // Nobody would see a shadow at night without a light
    float lantern = exp(-length((from - vec2(58.0, 0.0)) * vec2(0.6, 1.0)) / 48.0);
    return vec3(shape, dust, lantern) * smoothstep(0.0, 3.0, lap.z);
}`,
        sky: `
    if (uLapsSleigh[0].z >= 0.0 && isNear(uLapsSleigh[0].xy, 960.0)) {
        vec3 seen = sleigh(uLapsSleigh[0]);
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
    // In the grass, always in the same places
    vec2 nest = floor(ground / 120.0);
    float own = hash(nest + 3.0);
    if (own < 0.55 && land.b < 0.1 && land.g < 0.5) {
        vec2 from = floor((ground - nest * 120.0 - 20.0 - floor(vec2(hash(nest + 9.0), hash(nest + 17.0)) * 80.0)) / 1.5);
        float width = from.y < -2.0 ? 2.0 : from.y < 3.0 ? 3.0 : 2.0;
        float egg = step(abs(from.x + 0.5), width) * step(abs(from.y + 0.5), 4.0);
        float rim = step(abs(from.x + 0.5), width + 1.0) * step(abs(from.y + 0.5), 5.0);
        vec3 shell = 0.62 + 0.38 * cos(6.28 * (own * 9.0 + vec3(0.0, 0.33, 0.67)));
        float band = step(abs(from.y + 0.5), 1.0);
        result = over(result, vec3(0.10, 0.08, 0.14), rim * 0.55 * amount);
        result = over(result, mix(shell, vec3(1.0), band * 0.85 + 0.25 * step(from.x, -1.5)) * mix(uTint, vec3(1.0), 0.3), egg * amount);
    }`,
    },
    chickenRain: {
        functions: `
/** Each falls in a tall cell of its own, lands near the bottom of it, and walks off. */
vec4 chickens(vec2 at) {
    float column = floor(at.x / 104.0);
    float y = at.y + hash(vec2(column, 3.0)) * 1680.0;
    vec2 cell = vec2(column, floor(y / 240.0));
    float turns = uTime / 10.0 + hash(cell + 104.0) * 9.0;
    float own = hash(cell + floor(turns) * 3.7) / 0.6;
    if (own > 1.0) return vec4(0.0);
    float t = fract(turns) * 10.0;
    vec2 spot = vec2(104.0 * (0.35 + 0.3 * hash(cell + floor(turns) * 1.9)), 226.0);
    float up = max(0.0, 172.0 * (1.0 - t / 4.6));
    float facing = own < 0.5 ? 1.0 : -1.0;
    // It sways while it falls
    float side = sin(t * 2.4) * 7.0 * min(1.0, up / 30.0) - max(0.0, t - 5.4) * 7.0 * facing;
    vec2 from = vec2(at.x - column * 104.0, y - cell.y * 240.0) - spot - vec2(side, 0.0);
    float seen = smoothstep(0.0, 0.3, t) * smoothstep(10.0, 9.4, t);
    float shade = step(length(floor(from / 2.0) * 2.0 * vec2(1.0, 2.6)), 12.0 * (1.0 - up / 300.0)) * seen * 0.35;
    from.y += up;
    from.x *= facing;
    float turn = step(0.5, fract(t * (up > 0.0 ? 4.5 : 3.0)));
    float place = up > 0.0 ? mix(${spriteAt("chickenUp")}, ${spriteAt("chickenDown")}, turn)
        : t > 5.4 ? mix(${spriteAt("chickenStep")}, ${spriteAt("chickenStand")}, turn) : ${spriteAt("chickenStand")};
    vec4 bird = sprite(place, from / 2.0 + vec2(8.0, 15.5));
    return over(vec4(vec3(0.0), shade), bird.rgb * mix(uTint, vec3(1.0), 0.45), bird.a * seen);
}`,
        sky: `
    ANCHORED(falling, chickens)
    result = onTop(result, falling, amount * inside);`,
    },
} satisfies Partial<Record<EffectId, EffectCode>>;
