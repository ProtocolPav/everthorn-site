import type { EffectCode } from "@/components/features/map/core/effects/effect-code.ts";
import { FLOCK } from "@/components/features/map/core/effects/shared.ts";
import type { EffectId } from "@/components/features/map/lib/effects.ts";
import { CAT } from "@/components/features/map/lib/paths.ts";
import { spriteAt } from "@/components/features/map/lib/sprites.ts";

/** Blocks of cloud for each pixel of a shape, and how many pixels of sky each has to itself. */
const SHAPE = { pixel: 24, room: 34 };
const ROOM = (SHAPE.pixel * SHAPE.room).toFixed(1);
/** A flight of the parrots: how long it takes, in seconds, and how fast they are, in blocks per second. */
const FLIGHT = "44.0, 62.0";

export const FUN_CODE = {
    partyParrot: {
        shared: FLOCK,
        cloud: `
    // Clouds near the parrots catch their colours for a moment
    vec4 lap = uLapsPartyParrot[0];
    float away = length(puff.ground - lap.xy - vec2(flownBy(lap, ${FLIGHT}), 0.0));
    float near = (1.0 - smoothstep(350.0, 1100.0, away)) * smoothstep(0.0, 6.0, lap.z) * smoothstep(44.0, 38.0, lap.z);
    vec3 party = 0.84 + 0.16 * cos(6.28318 * (dot(puff.ground, vec2(0.0009, 0.0006)) + vec3(0.0, 0.33, 0.67)));
    colour = mix(colour, colour * party * 1.04, near * amount * (1.0 - puff.wall));`,
        sky: `
    if (isNear(uLapsPartyParrot[0].xy + vec2(flownBy(uLapsPartyParrot[0], ${FLIGHT}), 0.0), 380.0)) {
        vec4 parrots = flock(uLapsPartyParrot[0], 44.0, 5.0, 3.5, 62.0, 72.0, 6.0, ${spriteAt("parrotA")}, ${spriteAt("parrotB")});
        vec3 party = 0.56 + 0.44 * cos(6.28318 * (uTime * 0.25 + ground.x / 500.0 + vec3(0.0, 0.33, 0.67)));
        // Their eyes and beaks stay dark
        result = over(result, parrots.r > 0.3 ? party * (parrots.r + 0.12) : parrots.rgb, parrots.a * amount);
    }`,
    },
    disco: {
        functions: `
/** Seconds for each beat: slow, because lights that flash fast can make people ill. */
const float BEAT = 1.1;

/** Spotlights over the towns, each in its own colour. They swell with the beat, every other one in between. Their light falls off in steps, like in the game. */
vec4 spotlights() {
    float grain = max(4.0, uResolution);
    vec2 at = (floor(ground_ / grain) + 0.5) * grain;
    vec2 cell = floor(at / 170.0);
    vec3 sum = vec3(0.0);
    float all = 0.0;
    for (int i = 0; i < 9; i++) {
        float n = float(i);
        vec2 id = cell + vec2(mod(n, 3.0), floor(n / 3.0)) - 1.0;
        float own = hash(id + 33.0);
        float t = uTime * (0.08 + own * 0.05) + own * 60.0;
        vec2 place = (id + 0.5) * 170.0 + vec2(sin(t) + 0.4 * sin(t * 2.1), cos(t * 0.9) + 0.4 * cos(t * 1.7)) * 62.0;
        float shine = max(0.0, 1.0 - length(at - place) / (80.0 + 35.0 * own));
        float beat = 0.5 + 0.5 * cos(6.28318 * (uTime / BEAT + step(0.5, hash(id + 71.0)) * 0.5));
        shine *= 0.4 + 0.6 * beat * beat;
        shine = floor(shine * 6.0 + 0.6) / 6.0;
        vec3 colour = 0.5 + 0.5 * cos(6.28318 * (own * 5.0 + uTime * 0.035 + vec3(0.0, 0.33, 0.67)));
        sum += colour * shine;
        all += shine;
    }
    float most = min(1.0, all);
    return vec4(sum / max(all, 0.01) * most, most);
}`,
        ground: `
    if (town > 0.04) {
        float floor_ = smoothstep(0.06, 0.35, town) * amount;
        // The usual lights go down a little, as in a club
        result = over(result, vec3(0.03, 0.0, 0.08), floor_ * 0.38);
        vec4 lights = spotlights();
        result = onTop(result, lights, floor_ * 0.2);
        result.rgb += lights.rgb * floor_ * 0.42;
    }`,
    },
    giantCat: {
        functions: `
/** The shadow of a cat that's 300 blocks long. It walks through the whole world, and sits down now and then. */
float cat(vec4 lap) {
    vec2 from = ground_ - lap.xy;
    if (lap.w >= 0.5) from.x = -from.x;
    bool sits = ${CAT.sits.map((at) => `(lap.z > ${at.toFixed(1)} && lap.z < ${(at + CAT.rest).toFixed(1)})`).join(" || ")};
    float turn = step(0.5, fract(lap.z * (sits ? 0.4 : 0.7)));
    if (!sits) from.y += turn * 6.0;
    return sprite(sits ? mix(${spriteAt("catSitA")}, ${spriteAt("catSitB")}, turn) : mix(${spriteAt("catWalkA")}, ${spriteAt("catWalkB")}, turn), from / 20.0 + 8.0).a;
}`,
        sky: `
    if (uLapsGiantCat[0].z >= 0.0) result = over(result, vec3(0.02, 0.02, 0.08), cat(uLapsGiantCat[0]) * amount * 0.6);`,
    },
    cloudShapes: {
        shape: `
    // Here and there a cloud has a shape from the game. They keep some open sky around them, so people notice
    if (edge < 0.25) {
        vec2 home = floor(middle / ${ROOM});
        if (hash(home + 11.0) < 0.42) {
            vec2 corner = 3.0 + floor(vec2(hash(home + 1.3), hash(home + 7.1)) * ${(SHAPE.room - 22).toFixed(1)});
            vec2 at = (middle - home * ${ROOM}) / ${SHAPE.pixel.toFixed(1)} - corner;
            vec2 out_ = abs(at - 8.0);
            if (max(out_.x, out_.y) < 11.0) {
                vec4 art = sprite(${spriteAt("cloudSword")} + floor(hash(home + 3.9) * 3.999), at);
                // Uneven, like every cloud
                float shaped = art.a > 0.5 ? 0.03 + art.r * 0.32 + (shape - 0.5) * 0.12 : -1.0;
                above = amount > 0.5 ? (art.a > 0.5 ? max(0.01, shaped) : shaped) : above;
            }
        }
    }`,
    },
} satisfies Partial<Record<EffectId, EffectCode>>;
