import type { EffectCode } from "@/components/features/map/core/effects/effect-code.ts";
import { EYES } from "@/components/features/map/core/effects/shared.ts";
import type { EffectId } from "@/components/features/map/lib/effects.ts";
import { spriteAt } from "@/components/features/map/lib/sprites.ts";

export const NIGHT_CODE = {
    meteors: {
        functions: `
/** The crater a meteor leaves. It glows until the next one falls. */
vec4 crater(vec4 lap) {
    float age = lap.z - 2.2;
    if (age < 0.0) return vec4(0.0);
    vec2 at = floor((ground_ - lap.xy) / uResolution / 3.0) * 3.0;
    float away = length(at * vec2(1.0, 1.25)) * (0.9 + 0.25 * hash(at + lap.w * 50.0));
    float left = smoothstep(23.8, 17.0, lap.z);
    float heat = left * (0.55 + 0.45 * hash(at + floor(uTime * 1.6)));
    float inner = step(away, 19.0);
    float rim = step(away, 29.0) * (1.0 - inner);
    vec3 lava = mix(vec3(0.75, 0.13, 0.03), vec3(1.0, 0.72, 0.22), heat * smoothstep(21.0, 0.0, away));
    return vec4(mix(vec3(0.07, 0.05, 0.05), lava, inner), max(inner * 0.95, rim * 0.72) * left);
}

vec2 meteorWay(float seed) { return normalize(vec2(seed < 0.5 ? -0.75 : 0.75, 1.0)); }

/** The meteor itself: fire with a long tail. */
vec4 fireball(vec4 lap, out vec3 light) {
    light = vec3(0.0);
    if (lap.z < 0.0) return vec4(0.0);
    vec2 way = meteorWay(lap.w);
    vec2 here = (ground_ - lap.xy) / uResolution;
    float age = lap.z - 2.2;
    if (age > 0.0) {
        // One soft light where it lands, and a ring of dust
        float ring = abs(length(here) - 230.0 * (1.0 - exp(-age * 2.4)));
        light = vec3(1.0, 0.55, 0.22) * (exp(-length(here) / 130.0) * exp(-age * 1.7) * 0.6 + exp(-length(here) / 55.0) * smoothstep(21.0, 14.0, age) * 0.28);
        return vec4(0.75, 0.62, 0.52, step(ring, 5.0) * exp(-age * 2.6) * 0.5);
    }
    vec2 at = floor((here - way * age * 330.0) / 3.0) * 3.0;
    float behind = -dot(at, way);
    float beside = abs(dot(at, vec2(-way.y, way.x)));
    float ragged = hash(at + floor(uTime * 16.0)) * 0.5 + 0.5;
    float head = step(length(at), 15.0);
    float tail = step(0.0, behind) * step(beside, 14.0 * (1.0 - behind / 250.0) * ragged) * step(behind, 250.0);
    float hot = max(1.0 - length(at) / 34.0, 0.62 - behind / 330.0);
    vec3 fire = mix(vec3(0.72, 0.12, 0.05), vec3(1.0, 0.56, 0.14), smoothstep(0.0, 0.45, hot));
    fire = mix(fire, vec3(1.0, 0.95, 0.72), smoothstep(0.5, 0.85, hot));
    float seen = smoothstep(-2.2, -1.8, age);
    light = vec3(1.0, 0.52, 0.2) * exp(-length(at) / 95.0) * 0.5 * seen;
    return vec4(fire, max(head, tail * (1.0 - behind / 300.0)) * seen);
}`,
        ground: `
    for (int i = 0; i < 2; i++) {
        if (uLapsMeteors[i].z > 2.2 && isNear(uLapsMeteors[i].xy, 40.0)) {
            vec4 hole = crater(uLapsMeteors[i]);
            result = over(result, hole.rgb, hole.a * amount * inside);
        }
    }`,
        sky: `
    for (int i = 0; i < 2; i++) {
        vec4 lap = uLapsMeteors[i];
        // While it falls it's up there, and later there's only the glow of its crater
        vec2 place = lap.xy + meteorWay(lap.w) * min(0.0, lap.z - 2.2) * 330.0 * uResolution;
        if (lap.z > 0.0 && isNear(place, lap.z < 6.0 ? 460.0 : 230.0)) {
            vec3 light;
            vec4 fire = fireball(lap, light);
            result.rgb += light * amount * inside;
            result = over(result, fire.rgb, fire.a * amount * inside);
        }
    }`,
    },
    enderNight: {
        shared: EYES,
        ground: `
    // Pieces of the land teleport away, and come back a moment later
    vec2 chunk = floor(ground / 48.0);
    float turns = uTime / 7.0 + hash(chunk) * 7.0;
    float isGone = step(hash(chunk + floor(turns) * 1.3), 0.09);
    float gone = isGone * smoothstep(0.05, 0.22, fract(turns)) * smoothstep(0.95, 0.75, fract(turns));
    float bit = hash(floor(ground / max(3.0, uResolution * 3.0)) + 5.0);
    // Behind them is the inside of an End portal
    vec2 speck = floor(moving / 3.0);
    float star = hash(speck + 17.0);
    vec3 portal = mix(vec3(0.10, 0.02, 0.19), vec3(0.05, 0.13, 0.20), texture2D(uNoise, moving * 2.0 / REPEAT + uTime * 0.004).r);
    portal += vec3(0.42, 0.72, 0.78) * step(0.965, star) * (0.45 + 0.55 * sin(uTime * 0.9 + star * 900.0));
    result = over(result, portal, step(bit, gone * 1.05 - 0.02) * 0.94 * amount * inside);
    // Its last pieces glow
    float rim = isGone * step(abs(bit - gone), 0.07) * step(0.03, gone) * step(gone, 0.97);
    result = over(result, vec3(0.83, 0.38, 1.0), rim * amount * inside);`,
        sky: `
    // Purple motes that rise, as around an Enderman
    vec2 rising = moving + vec2(sin(uTime * 0.7 + floor(moving.x / 33.0)) * 5.0, uTime * 14.0);
    vec2 cell = floor(rising / 33.0);
    float own = hash(cell);
    vec2 from = floor(rising - cell * 33.0) - 5.0 - floor(vec2(hash(cell + 2.0), hash(cell + 6.0)) * 22.0);
    float mote = step(0.62, own) * plus(from, step(0.9, own)) * (0.5 + 0.5 * sin(uTime * 1.3 + own * 50.0));
    result = over(result, vec3(0.78, 0.36, 1.0), mote * amount * inside * 0.8);
    result = over(result, vec3(0.93, 0.58, 1.0), eyes(moving, 0.3) * amount * inside);`,
    },
    sculkNight: {
        ground: `
    // Veins grow over the land, and light up with every beat of a slow heart
    float grain = size / 4.0;
    vec2 at = (floor(ground / grain) + 0.5) * grain;
    float spread = smoothstep(0.38, 0.62, texture2D(uNoise, at * 0.42 / REPEAT).r) * step(land.b, 0.5);
    if (spread > 0.0) {
        float wide = texture2D(uNoise, at * 1.5 / REPEAT + 0.31).r;
        float fine = texture2D(uNoise, at * 3.7 / REPEAT + 0.77).g;
        float ridge = min(abs(wide - 0.5), abs(fine - 0.5) * 1.9);
        float beat = fract(uTime / 3.0 - length(at) / 2400.0);
        float pulse = smoothstep(0.0, 0.05, beat) * exp(-beat * 7.0) + 0.7 * smoothstep(0.2, 0.25, beat) * exp(-max(0.0, beat - 0.2) * 7.0);
        float vein = step(ridge, 0.028) * step(hash(at), 0.9);
        float flesh = step(ridge, 0.10 + 0.05 * hash(at + 3.0));
        result = over(result, vec3(0.01, 0.055, 0.085), flesh * spread * 0.8 * amount * inside);
        result = over(result, mix(vec3(0.02, 0.33, 0.40), vec3(0.24, 0.95, 0.92), pulse), vein * step(0.35, spread) * amount * inside);
        float spore = step(0.985, hash(at + 9.0)) * step(0.5, spread);
        result = over(result, vec3(0.35, 0.98, 0.95), spore * (0.3 + 0.7 * pulse) * amount * inside);
    }`,
    },
    fireworks: {
        functions: `
/** Up from a town, and then a ball of sparks that fall and go out. */
vec4 firework(vec4 lap, out vec3 light) {
    light = vec3(0.0);
    float age = lap.z - 0.8;
    if (lap.z < 0.0 || age > 2.2) return vec4(0.0);
    vec2 at = (ground_ - lap.xy) / uResolution + vec2(0.0, 70.0);
    float size = 48.0 + 46.0 * fract(lap.w * 13.0);
    at = floor(at / 2.0) * 2.0;
    vec3 colour = 0.58 + 0.42 * cos(6.28318 * (lap.w * 7.0 + vec3(0.0, 0.33, 0.67)));
    if (age < 0.0) {
        float up = 78.0 * age * age / 0.64;
        return vec4(1.0, 0.88, 0.6, step(abs(at.x), 1.0) * step(up, at.y) * step(at.y, up + 13.0) * 0.9);
    }
    float grown = 1.0 - exp(-age * 3.4);
    float left = smoothstep(2.2, 0.9, age);
    light = colour * exp(-length(at) / size) * exp(-age * 1.6) * smoothstep(0.0, 0.12, age) * smoothstep(size * 2.2, size * 1.6, length(at)) * 0.34;
    at.y -= 24.0 * age * age;
    if (length(at) > size * 1.3) return vec4(0.0);
    float turn = atan(at.y, at.x) / 6.28318;
    float spark = 0.0;
    for (int i = 0; i < 2; i++) {
        float many = i == 0 ? 18.0 : 9.0;
        float ray = floor(turn * many + 0.5);
        float way = ray / many * 6.28318;
        float reach = size * grown * (i == 0 ? 0.86 + 0.2 * hash(vec2(ray, lap.w * 90.0)) : 0.5);
        float along = dot(at, vec2(cos(way), sin(way)));
        float beside = abs(dot(at, vec2(-sin(way), cos(way))));
        // A bright tip with a short tail
        float tail = (reach - along) / (10.0 + 20.0 * exp(-age * 2.0));
        spark = max(spark, step(beside, 1.6) * step(0.0, tail) * max(0.0, 1.0 - tail));
    }
    float twinkle = age > 1.2 ? step(0.4, hash(at + floor(uTime * 9.0))) : 1.0;
    return vec4(mix(colour, vec3(1.0), smoothstep(0.6, 1.0, spark) * 0.6), spark * left * twinkle);
}`,
        sky: `
    for (int i = 0; i < 5; i++) {
        vec4 lap = uLapsFireworks[i];
        if (lap.z > 0.0 && lap.z < 3.0 && isNear(lap.xy - vec2(0.0, 70.0) * uResolution, lap.z < 0.8 ? 90.0 : 206.0)) {
            vec3 light;
            vec4 sparks = firework(lap, light);
            result.rgb += light * amount * inside;
            result = over(result, sparks.rgb, sparks.a * amount * inside);
        }
    }`,
    },
    everthornShow: {
        functions: `
/** Sparks in the shape of an E, in a pastel rainbow. */
vec4 bigLetter(vec4 lap, out vec3 light) {
    light = vec3(0.0);
    float age = lap.z - 0.8;
    if (age < 0.0 || age > 4.4) return vec4(0.0);
    float pixel = 11.0 * (1.0 - exp(-age * 3.0)) + 0.5;
    vec2 at = (ground_ - lap.xy) / uResolution + vec2(0.0, 90.0 - 7.0 * age * age);
    vec2 cell = floor(at / pixel + 8.0);
    vec2 from = abs((fract(at / pixel + 8.0) - 0.5) * pixel);
    vec3 colour = 0.80 + 0.20 * cos(6.28318 * (cell.x * 0.05 + cell.y * 0.07 + age * 0.12 + vec3(0.0, 0.33, 0.67)));
    float left = smoothstep(4.4, 2.6, age);
    light = colour * exp(-length(at) / 130.0) * exp(-age * 0.8) * smoothstep(0.0, 0.2, age) * 0.4;
    float dot_ = step(max(from.x, from.y), max(1.0, pixel * 0.27));
    return vec4(colour, sprite(${spriteAt("letterE")}, at / pixel + 8.0).a * dot_ * left * step(hash(cell + 2.0), left * 1.3));
}`,
        sky: `
    if (isNear(uLapsEverthornShow[0].xy, 420.0)) {
        vec3 glow_;
        vec4 letter = bigLetter(uLapsEverthornShow[0], glow_);
        result.rgb += glow_ * amount * inside;
        result = over(result, letter.rgb, letter.a * amount * inside);
    }`,
    },
    chargedStorm: {
        cloud: `
    // Blue sparks run along the edges of the fronts, like on a charged creeper
    float own = hash(puff.cell + 55.0);
    float charge = pow(0.5 + 0.5 * sin(uTime * (0.8 + own * 1.4) + own * 90.0 + puff.ground.x * 0.004), 6.0);
    charge *= step(0.45, own) * (1.0 - smoothstep(0.15, 0.9, puff.core)) * (1.0 - puff.wall);
    colour = mix(colour, vec3(0.28, 0.86, 1.0), charge * amount * 0.85);`,
    },
} satisfies Partial<Record<EffectId, EffectCode>>;
