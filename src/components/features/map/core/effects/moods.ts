import type { EffectCode } from "@/components/features/map/core/effects/effect-code.ts";
import type { EffectId } from "@/components/features/map/lib/effects.ts";

export const MOOD_CODE = {
    aurora: {
        functions: `
/** Curtains of light that hang over the snow, made of rays: green below and violet above. */
vec3 aurora() {
    vec2 around = vec2(130.0, 0.0);
    float cold = 0.0;
    for (int i = 0; i < 4; i++) {
        cold += texture2D(uClimate, (ground_ + around) / CLIMATE_SIDE + 0.5).r * 0.25;
        around = vec2(-around.y, around.x);
    }
    if (cold < 0.02) return vec3(0.0);
    vec2 at = (floor(ground_ / size_ * 2.0) + 0.5) * size_ / 2.0;
    vec3 light = vec3(0.0);
    for (int i = 0; i < 2; i++) {
        float id = float(i);
        float bend = texture2D(uNoise, vec2(at.x * 0.55 + uTime * 5.0, uTime * 3.0 + id * 1900.0) / REPEAT).r;
        // How far above the lower edge of the nearest curtain
        float up = mod(-at.y + bend * 520.0 + id * 390.0 + at.x * 0.12, 780.0) / 330.0;
        float ray = texture2D(uNoise, vec2(at.x * 4.0 + bend * 900.0 - uTime * 9.0, 700.0 + id * 800.0) / REPEAT).g;
        float height = 0.45 + 0.55 * ray;
        float shine = smoothstep(0.0, 0.07, up) * smoothstep(height, 0.05, up) * (0.35 + 0.65 * ray);
        light += mix(vec3(0.16, 0.95, 0.50), vec3(0.55, 0.22, 0.95), smoothstep(0.1, 0.7, up)) * shine;
    }
    return light * smoothstep(0.02, 0.5, cold);
}`,
        ground: `
    result.rgb += aurora() * amount * 0.5 * inside;`,
    },
    shootingStars: {
        functions: `
/** A star that falls over the land: how much of its streak is here, and how brightly it lights up the ground. */
vec2 fallingStar(vec4 lap) {
    float share = lap.z / 1.1;
    if (share < 0.0 || share > 1.0) return vec2(0.0);
    vec2 way = normalize(vec2(lap.w < 0.5 ? 1.0 : -1.0, 0.3 + lap.w * 0.4));
    vec2 at = floor((ground_ - lap.xy) / uResolution / 2.0) * 2.0 - way * (share - 0.5) * 620.0;
    float behind = -dot(at, way);
    float beside = abs(dot(at, vec2(-way.y, way.x)));
    float shine = sin(share * 3.14);
    float streak = step(0.0, behind) * max(0.0, 1.0 - behind / 210.0) * step(beside, 2.4 * (1.0 - behind / 230.0));
    return vec2(streak, exp(-length(at) / 75.0)) * shine;
}`,
        sky: `
    for (int i = 0; i < 2; i++) {
        vec2 star = fallingStar(uLapsShootingStars[i]) * amount * inside;
        result.rgb += vec3(0.55, 0.70, 1.0) * star.y * 0.5;
        result = over(result, mix(vec3(0.6, 0.78, 1.0), vec3(1.0), star.x), star.x);
    }`,
    },
    goldenHour: {
        sky: `
    // Dust that hangs in the light, and drifts so slowly that it seems to stand still
    vec2 dusty = moving + vec2(uTime * -5.0, sin(uTime * 0.2) * 9.0);
    vec2 cell = floor(dusty / 41.0);
    float own = hash(cell);
    vec2 from = floor(dusty - cell * 41.0) - 6.0 - floor(vec2(hash(cell + 5.0), hash(cell + 9.0)) * 28.0);
    float seen = step(0.5, own) * plus(from, step(0.93, own)) * (0.5 + 0.5 * sin(uTime * (0.4 + own) + own * 60.0));
    result = over(result, vec3(1.0, 0.86, 0.50), seen * amount * inside * 0.75);
    // Windows and roofs that catch the sun
    vec2 roof = floor(moving / 26.0);
    own = hash(roof + 31.0);
    from = floor(moving - roof * 26.0) - 5.0 - floor(vec2(hash(roof + 2.0), hash(roof + 7.0)) * 16.0);
    float turn = max(0.0, sin(uTime * (0.5 + own * 0.5) + own * 70.0) * 4.0 - 3.0);
    result = over(result, vec3(1.0, 0.93, 0.68), step(0.55, own) * smoothstep(0.25, 0.6, town) * plus(from, floor(turn * 2.9)) * turn * amount);`,
    },
} satisfies Partial<Record<EffectId, EffectCode>>;
