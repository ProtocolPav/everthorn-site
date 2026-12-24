import type { EffectCode } from "@/components/features/map/core/effects/effect-code.ts";
import { FLOCK } from "@/components/features/map/core/effects/shared.ts";
import type { EffectId } from "@/components/features/map/lib/effects.ts";
import { spriteAt } from "@/components/features/map/lib/sprites.ts";

/** Blocks of cloud for each pixel of a shape, and how much sky each has to itself. */
const SHAPE = { pixel: 24, room: 32 };

/** Creatures fall in tall cells of their own, `apart` px wide and `tall` px high, and land near the bottom of them. */
const FALLER = `
struct Faller {
    vec2 at;     // From where it lands, in px
    float age;   // In seconds
    float own;
    float there;
};

Faller faller(vec2 px, float apart, float tall, float seconds, float share) {
    float column = floor(px.x / apart);
    float y = px.y + hash(vec2(column, 3.0)) * tall * 7.0;
    vec2 cell = vec2(column, floor(y / tall));
    float own = hash(cell + apart);
    float turns = uTime / seconds + own * 9.0;
    float id = hash(cell + floor(turns) * 3.7);
    vec2 spot = vec2(apart * (0.35 + 0.3 * hash(cell + floor(turns) * 1.9)), tall - 14.0);
    return Faller(vec2(px.x - column * apart, y - cell.y * tall) - spot, fract(turns) * seconds, id / share, step(id, share));
}`;

export const FUN_CODE = {
    partyParrot: {
        shared: FLOCK,
        cloud: `
    // Every colour, one after the other, all over the sky
    vec3 party = 0.56 + 0.44 * cos(6.28318 * (uTime * 0.05 + dot(puff.ground, vec2(0.0009, 0.0004)) + vec3(0.0, 0.33, 0.67)));
    colour = mix(colour, party * (0.35 + 0.85 * dot(colour, vec3(0.333))), amount * 0.92);`,
        sky: `
    vec4 parrots = flock(uLapsPartyParrot[0], 5.0, 3.0, 105.0, 58.0, 5.0, ${spriteAt("parrotA")}, ${spriteAt("parrotB")});
    vec3 party = 0.56 + 0.44 * cos(6.28318 * (uTime * 0.4 + ground.x / uResolution / 420.0 + vec3(0.0, 0.33, 0.67)));
    // Their eyes and beaks stay dark
    result = over(result, parrots.r > 0.3 ? party * (parrots.r + 0.12) : parrots.rgb, parrots.a * amount);`,
    },
    slimeRain: {
        shared: FALLER,
        functions: `
vec4 slimes(vec2 px, out float shade) {
    shade = 0.0;
    Faller one = faller(px, 78.0, 250.0, 6.0, 0.55);
    if (one.there < 0.5) return vec4(0.0);
    float t = one.age;
    float up = 0.0;
    if (t < 0.7) up = 175.0 * (1.0 - t * t / 0.49);
    else if (t < 1.35) up = 112.0 * (t - 0.7) / 0.65 * (1.35 - t) / 0.65;
    else if (t < 1.75) up = 40.0 * (t - 1.35) / 0.4 * (1.75 - t) / 0.4;
    // It gets flat where it lands, and wobbles afterwards
    float flat_ = 0.0;
    if (t > 0.7) flat_ += 0.42 * exp(-(t - 0.7) * 9.0);
    if (t > 1.35) flat_ += 0.30 * exp(-(t - 1.35) * 9.0);
    if (t > 1.75) flat_ += 0.24 * exp(-(t - 1.75) * 3.0) * cos((t - 1.75) * 13.0);
    float scale = one.own < 0.3 ? 1.0 : one.own < 0.75 ? 2.0 : 3.0;
    float width = 7.0 * scale * (1.0 - up / 330.0);
    shade = step(length(floor(one.at / 2.0) * 2.0 * vec2(1.0, 2.6)), width) * smoothstep(5.6, 5.2, t) * 0.4;
    vec2 from = one.at + vec2(0.0, up);
    if (t < 5.1) return sprite(${spriteAt("slime")}, vec2(from.x / (1.0 + flat_), from.y / (1.0 - flat_)) / scale + vec2(8.0, 15.5)) * vec4(1.0, 1.0, 1.0, 0.9) * step(0.05, t);
    // Pop: it leaves in drops
    float gone = (t - 5.1) / 0.9;
    float drop = 0.0;
    for (int i = 0; i < 6; i++) {
        float way = float(i) * 1.047 + one.own * 5.0;
        vec2 to = vec2(cos(way), sin(way) * 0.6) * (6.0 + 26.0 * sqrt(gone)) * (0.5 + scale * 0.3) + vec2(0.0, 26.0 * gone * gone - 8.0);
        vec2 away = abs(floor((from - to) / 2.0));
        drop = max(drop, step(max(away.x, away.y), scale * 0.6));
    }
    return vec4(0.48, 0.80, 0.38, drop * (1.0 - gone));
}`,
        sky: `
    float shade_;
    vec4 slime = slimes(moving, shade_);
    result = over(result, vec3(0.0, 0.03, 0.0), shade_ * amount * inside);
    result = over(result, slime.rgb * mix(uTint, vec3(1.0), 0.45), slime.a * amount * inside);`,
    },
    chickenRain: {
        shared: FALLER,
        functions: `
vec4 chickens(vec2 px, out float shade) {
    Faller one = faller(px, 104.0, 240.0, 10.0, 0.6);
    float t = one.age;
    float up = max(0.0, 172.0 * (1.0 - t / 4.6));
    float facing = one.own < 0.5 ? 1.0 : -1.0;
    // It sways while it falls, then walks off
    float side = sin(t * 2.4) * 7.0 * min(1.0, up / 30.0) - max(0.0, t - 5.4) * 7.0 * facing;
    vec2 from = one.at - vec2(side, 0.0);
    float seen = one.there * smoothstep(0.0, 0.3, t) * smoothstep(10.0, 9.4, t);
    shade = step(length(floor(from / 2.0) * 2.0 * vec2(1.0, 2.6)), 12.0 * (1.0 - up / 300.0)) * seen * 0.35;
    from.y += up;
    from.x *= facing;
    float turn = step(0.5, fract(t * (up > 0.0 ? 4.5 : 3.0)));
    float place = up > 0.0 ? mix(${spriteAt("chickenUp")}, ${spriteAt("chickenDown")}, turn)
        : t > 5.4 ? mix(${spriteAt("chickenStep")}, ${spriteAt("chickenStand")}, turn) : ${spriteAt("chickenStand")};
    vec4 bird = sprite(place, from / 2.0 + vec2(8.0, 15.5));
    return vec4(bird.rgb, bird.a * seen);
}`,
        sky: `
    float shade_;
    vec4 chicken = chickens(moving, shade_);
    result = over(result, vec3(0.0, 0.0, 0.03), shade_ * amount * inside);
    result = over(result, chicken.rgb * mix(uTint, vec3(1.0), 0.45), chicken.a * amount * inside);`,
    },
    upsideDownRain: {
        ground: `
    result = over(result, vec3(0.05, 0.10, 0.16), 0.24 * amount * inside);
    result = over(result, vec3(0.62, 0.94, 0.95), splashes(moving, 1.0) * 0.3 * amount * inside * smoothstep(3.0, 1.0, uResolution));`,
        sky: `
    // The same rain, on its head
    vec2 turned = vec2(moving.x, -moving.y);
    float rising = drops(turned + 71.0, 1.0, 9.0, 34.0, 8.0, 260.0) * 0.4;
    rising = max(rising, drops(turned, 1.0, 17.0, 62.0, 15.0, 380.0) * 0.7);
    rising = max(rising, drops(turned + 33.0, 2.0, 21.0, 66.0, 12.0, 280.0) * 0.6);
    result = over(result, vec3(0.66, 0.96, 0.96) * mix(uTint, vec3(1.0), 0.4), rising * amount * inside);`,
    },
    disco: {
        ground: `
    // Every town is a dance floor
    if (town > 0.05) {
        vec2 tile = floor(ground / 24.0);
        float beat = uTime / 2.5;
        float from = hash(tile + floor(beat) * 1.7);
        float to = hash(tile + (floor(beat) + 1.0) * 1.7);
        float hue = mix(from, to, smoothstep(0.35, 1.0, fract(beat)));
        vec3 colour = 0.55 + 0.45 * cos(6.28318 * (hue + vec3(0.0, 0.33, 0.67)));
        vec2 inner = abs(fract(ground / 24.0) - 0.5);
        float gap = mix(1.0, step(max(inner.x, inner.y), 0.46), smoothstep(2.0, 0.8, uResolution));
        result = over(result, colour, smoothstep(0.08, 0.5, town) * gap * amount * 0.46);
    }`,
    },
    giantCat: {
        functions: `
/** The shadow of a cat far larger than any house. It walks to the middle, sits down for a while, and goes on. */
float cat(vec4 lap) {
    vec2 at = (ground_ - lap.xy) / uResolution;
    at.x *= lap.w < 0.5 ? 1.0 : -1.0;
    float t = lap.z;
    float walked = min(t, 12.0) + max(0.0, t - 22.0) - 12.0;
    vec2 from = at - vec2(walked * 78.0, 30.0);
    bool sits = t > 12.0 && t < 22.0;
    float turn = step(0.5, fract(t * (sits ? 0.45 : 1.25)));
    if (!sits) from.y += turn * 5.0;
    return sprite(sits ? mix(${spriteAt("catSitA")}, ${spriteAt("catSitB")}, turn) : mix(${spriteAt("catWalkA")}, ${spriteAt("catWalkB")}, turn), from / 20.0 + 8.0).a;
}`,
        sky: `
    if (uLapsGiantCat[0].z >= 0.0) result = over(result, vec3(0.02, 0.02, 0.08), cat(uLapsGiantCat[0]) * amount * 0.62);`,
    },
    cloudShapes: {
        shape: `
    // Creepers, pigs, swords and cats in place of the usual clouds
    if (hash(cell + 91.0) < amount * 1.02 && edge < 0.25) {
        vec2 home = floor(middle / ${(SHAPE.pixel * SHAPE.room).toFixed(1)});
        vec2 corner = floor(vec2(hash(home + 1.3), hash(home + 7.1)) * ${(SHAPE.room - 16).toFixed(1)});
        vec4 art = sprite(${spriteAt("cloudCreeper")} + floor(hash(home + 3.9) * 3.999), (middle - home * ${(SHAPE.pixel * SHAPE.room).toFixed(1)}) / ${SHAPE.pixel.toFixed(1)} - corner);
        above = hash(home + 11.0) < 0.55 && art.a > 0.5 ? 0.02 + art.r * 0.32 : -1.0;
    }`,
    },
} satisfies Partial<Record<EffectId, EffectCode>>;
