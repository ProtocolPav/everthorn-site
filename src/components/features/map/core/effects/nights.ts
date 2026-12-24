import type { EffectCode } from "@/components/features/map/core/effects/effect-code.ts";
import { EYES, MOTES } from "@/components/features/map/core/effects/shared.ts";
import type { EffectId } from "@/components/features/map/lib/effects.ts";

export const NIGHT_CODE = {
    meteors: {
        functions: `
/** Real meteors burn in the colour of what they're made of: copper green, iron yellow, calcium violet. */
vec3 meteorColour(float seed) {
    float kind = floor(fract(seed * 13.0) * 5.0);
    return kind < 1.0 ? vec3(0.20, 1.0, 0.48) : kind < 2.0 ? vec3(0.36, 0.72, 1.0) : kind < 3.0 ? vec3(1.0, 0.56, 0.14)
        : kind < 4.0 ? vec3(0.70, 0.36, 1.0) : vec3(1.0, 0.24, 0.20);
}
vec2 meteorWay(float seed) { return normalize(vec2(seed < 0.5 ? -0.75 : 0.75, 1.0)); }

/** The crater a meteor leaves. It glows for a long time. */
vec4 crater(vec4 lap) {
    float grain = max(3.0, uResolution);
    vec2 at = (floor((ground_ - lap.xy) / grain) + 0.5) * grain;
    float away = length(at * vec2(1.0, 1.25)) * (0.9 + 0.25 * hash(floor(at) + floor(lap.w * 50.0)));
    float left = smoothstep(42.0, 30.0, lap.z);
    float heat = left * (0.55 + 0.45 * hash(floor(at) + floor(uTime * 1.2)));
    float inner = step(away, 20.0);
    float rim = step(away, 31.0) * (1.0 - inner);
    vec3 colour = meteorColour(lap.w);
    vec3 lava = mix(colour * 0.55, mix(colour, vec3(1.0), 0.6), heat * smoothstep(22.0, 0.0, away));
    return vec4(mix(vec3(0.07, 0.05, 0.06), lava, inner), max(inner * 0.95, rim * 0.72) * left);
}

/** The meteor itself, with a long tail, and the light it gives. */
vec4 fireball(vec4 lap, out vec3 light) {
    vec3 colour = meteorColour(lap.w);
    vec2 way = meteorWay(lap.w);
    vec2 here = ground_ - lap.xy;
    float age = lap.z - 2.2;
    if (age > 0.0) {
        // One soft light where it lands, and a ring of dust
        float ring = abs(length(here) - 200.0 * (1.0 - exp(-age * 2.4)));
        light = colour * smoothstep(330.0, 180.0, length(here)) * (exp(-length(here) / 130.0) * exp(-age * 1.7) * 0.6 + exp(-length(here) / 55.0) * smoothstep(39.0, 26.0, age) * 0.28);
        return vec4(mix(colour, vec3(0.75), 0.6), step(ring, max(5.0, uResolution)) * exp(-age * 2.6) * 0.5);
    }
    float grain = max(3.0, uResolution);
    vec2 at = floor((here - way * age * 330.0) / grain) * grain;
    float behind = -dot(at, way);
    float beside = abs(dot(at, vec2(-way.y, way.x)));
    float ragged = hash(floor(at) + floor(uTime * 16.0)) * 0.5 + 0.5;
    float head = step(length(at), 15.0);
    float tail = step(0.0, behind) * step(beside, 14.0 * (1.0 - behind / 250.0) * ragged) * step(behind, 250.0);
    float hot = max(1.0 - length(at) / 34.0, 0.62 - behind / 330.0);
    vec3 fire = mix(colour * 0.6, colour, smoothstep(0.0, 0.45, hot));
    fire = mix(fire, mix(colour, vec3(1.0), 0.85), smoothstep(0.5, 0.85, hot));
    float seen = smoothstep(-2.2, -1.8, age);
    light = colour * exp(-length(at) / 95.0) * smoothstep(190.0, 100.0, length(at)) * 0.5 * seen;
    return vec4(fire, max(head, tail * (1.0 - behind / 300.0)) * seen);
}`,
        ground: `
    for (int i = 0; i < 2; i++) {
        if (uLapsMeteors[i].z > 2.2 && isNear(uLapsMeteors[i].xy, 42.0)) {
            vec4 hole = crater(uLapsMeteors[i]);
            result = over(result, hole.rgb, hole.a * amount * inside);
        }
    }`,
        sky: `
    for (int i = 0; i < 2; i++) {
        vec4 lap = uLapsMeteors[i];
        // While it falls it's up there, and later there's only the glow of its crater
        vec2 way = meteorWay(lap.w);
        vec2 place = lap.xy + way * min(0.0, lap.z - 2.2) * 330.0;
        // The middle between its head and the end of its tail
        if (lap.z < 2.2) place -= way * 60.0;
        if (lap.z > 0.0 && isNear(place, lap.z < 2.2 ? 215.0 : lap.z < 6.0 ? 330.0 : 230.0)) {
            vec3 light;
            vec4 fire = fireball(lap, light);
            result.rgb += light * amount * inside;
            result = over(result, fire.rgb, fire.a * amount * inside);
        }
    }`,
    },
    enderNight: {
        shared: `${EYES}
${MOTES}`,
        functions: `
/** Purple motes that rise as around an Enderman, and a few pairs of eyes. */
vec4 enderMotes(vec2 at) {
    float mote = motes(at, 33.0, 14.0, 0.38, 1.0) * 0.8;
    return over(vec4(vec3(0.78, 0.36, 1.0) * mote, mote), vec3(0.93, 0.58, 1.0), eyes(at, 0.3));
}`,
        sky: `
    ANCHORED(ender, enderMotes)
    result = onTop(result, ender, amount * inside);`,
    },
    sculkNight: {
        functions: `
/** Sculk that has grown out from a few places. "spread" is how far, 0 to 1. */
vec4 sculk(float spread) {
    float grain = max(4.0, uResolution * 1.5);
    vec2 at = (floor(ground_ / grain) + 0.5) * grain;
    float ragged = (texture2D(uNoise, at * 1.1 / REPEAT + 0.31).r - 0.5) * 300.0 + (texture2D(uNoise, at * 3.9 / REPEAT + 0.77).g - 0.5) * 130.0;
    vec2 cell = floor(at / 760.0 - 0.5);
    float deep = -1000.0;
    float from = 0.0;
    for (int i = 0; i < 4; i++) {
        vec2 id = cell + vec2(mod(float(i), 2.0), floor(float(i) / 2.0));
        float own = hash(id + 61.0);
        if (own > 0.62) continue;
        vec2 source = (id + 0.25 + 0.5 * vec2(hash(id + 5.0), hash(id + 14.0))) * 760.0;
        float away = length(at - source);
        // It never quite holds still
        float reach = (150.0 + own * 260.0) * spread + sin(uTime * 0.09 + own * 40.0) * 14.0;
        float here = reach - away - ragged;
        if (here > deep) { deep = here; from = away; }
    }
    float own = hash(floor(at / grain));
    // Single blocks at the edge, and closed ground further in
    if (deep / 70.0 < own) return vec4(0.0);
    float blotch = hash(floor(at / grain / 2.0) + 8.0);
    vec3 flesh = mix(vec3(0.012, 0.045, 0.065), vec3(0.03, 0.12, 0.15), step(0.72, blotch) * 0.7 + own * 0.3);
    // A heartbeat runs outwards from each source: two soft beats, then a long pause
    float beat = fract(uTime / 4.0 - from / 1500.0);
    float pulse = smoothstep(0.0, 0.06, beat) * exp(-beat * 6.0) + 0.6 * smoothstep(0.2, 0.26, beat) * exp(-max(0.0, beat - 0.2) * 6.0);
    float speck = step(0.955, hash(floor(at / grain) + 27.0));
    return vec4(mix(flesh, vec3(0.16, 0.80, 0.82), speck * (0.12 + 0.75 * pulse)), 0.86);
}`,
        ground: `
    if (land.b < 0.5) {
        vec4 grown = sculk(amount);
        result = over(result, grown.rgb, grown.a * min(1.0, amount * 4.0) * inside);
    }`,
    },
    fireworks: {
        functions: `
/** Up from a town, and then a ball of sparks that fall and go out. */
vec4 firework(vec4 lap, out vec3 light) {
    light = vec3(0.0);
    float age = lap.z - 0.8;
    float size = 52.0 + 50.0 * fract(lap.w * 13.0);
    // Sparks are never smaller than a pixel of the screen
    float grain = max(2.0, uResolution);
    vec2 at = floor((ground_ - lap.xy + vec2(0.0, 70.0)) / grain) * grain;
    vec3 colour = 0.58 + 0.42 * cos(6.28318 * (lap.w * 7.0 + vec3(0.0, 0.33, 0.67)));
    if (age < 0.0) {
        float up = 78.0 * age * age / 0.64;
        return vec4(1.0, 0.88, 0.6, step(abs(at.x), grain * 0.5) * step(up, at.y) * step(at.y, up + 13.0) * 0.9);
    }
    float grown = 1.0 - exp(-age * 3.4);
    float left = smoothstep(2.2, 0.9, age);
    light = colour * exp(-length(at) / size) * exp(-age * 1.6) * smoothstep(0.0, 0.12, age) * smoothstep(size * 2.0, size * 1.5, length(at)) * 0.34;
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
        spark = max(spark, step(beside, grain * 0.8) * step(0.0, tail) * max(0.0, 1.0 - tail));
    }
    float twinkle = age > 1.2 ? step(0.4, hash(floor(at) + floor(uTime * 9.0))) : 1.0;
    return vec4(mix(colour, vec3(1.0), smoothstep(0.6, 1.0, spark) * 0.6), spark * left * twinkle);
}`,
        sky: `
    for (int i = 0; i < 4; i++) {
        vec4 lap = uLapsFireworks[i];
        // About every third one stays away, so there are pauses
        if (lap.z > 0.0 && lap.z < 3.0 && fract(lap.w * 37.0) < 0.65 && isNear(lap.xy - vec2(0.0, 70.0), lap.z < 0.8 ? 90.0 : 206.0)) {
            vec3 light;
            vec4 sparks = firework(lap, light);
            result.rgb += light * amount * inside;
            result = over(result, sparks.rgb, sparks.a * amount * inside);
        }
    }`,
    },
} satisfies Partial<Record<EffectId, EffectCode>>;
