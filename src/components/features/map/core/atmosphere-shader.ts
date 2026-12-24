import { MOST_GUSTS } from "@/components/features/map/lib/gusts.ts";

/** A cloud is made of blocks this wide, like in Minecraft. */
const CLOUD_BLOCK = 12;
/** Cells along each side of the noise picture. */
export const NOISE_SIDE = 512;
/** After this many blocks the noise starts over. */
export const NOISE_REPEAT = CLOUD_BLOCK * NOISE_SIDE;

export const VERTEX_SHADER = `
attribute vec2 corner;
void main() { gl_Position = vec4(corner, 0.0, 1.0); }
`;

/**
 * Everything above the ground, drawn at once. Positions are in blocks, with z down like in Minecraft. The result
 * covers the ground, except for light, which is only added to it.
 */
export const FRAGMENT_SHADER = `
precision highp float;

uniform sampler2D uNoise;
uniform vec2 uSize;        // The screen, in px
uniform vec2 uCenter;      // The block in the middle
uniform float uResolution; // Blocks per px
uniform vec2 uWind;        // How far the clouds have moved, in blocks
uniform vec2 uChange;      // Moves slower, so clouds also change shape
uniform vec2 uPan;         // How far the ground has moved, in px
uniform float uTime;
uniform float uFade;

uniform float uCover;
uniform float uGloom;
uniform float uGrey;
uniform float uRain;
uniform float uCloud;      // How solid the clouds over the land are
uniform float uShadow;
uniform vec3 uTint;        // The time of day
uniform vec4 uGusts[${MOST_GUSTS}]; // Where the wind blows clouds away: x, z, reach and strength
uniform float uGone;       // How many clouds are gone everywhere, 0 to 1

uniform float uRadius;
uniform float uDepth;
uniform vec3 uLit;
uniform vec3 uShade;
uniform vec3 uFar;
uniform vec4 uSpark;

uniform vec2 uStrike;      // In blocks
uniform float uStrikeLight;
uniform float uStrikeSeed;

const float REPEAT = ${NOISE_REPEAT.toFixed(1)};
const float BLOCK = ${CLOUD_BLOCK.toFixed(1)};
/** Smaller than this many px, blocks are only noise. Then larger ones take over. */
const float SMALLEST = 6.0;

float hash(vec2 p) {
    vec3 q = fract(vec3(p.xyx) * 0.1031);
    q += dot(q, q.yzx + 33.33);
    return fract((q.x + q.y) * q.z);
}

/** One block of cloud. */
struct Puff {
    float there;
    float height; // 0 to 3
    float wall;   // How much it belongs to the border, 0 to 1
    vec2 ground;  // The spot below its middle
    vec2 cell;
    float above;  // How far its middle is inside the cloud
};

Puff puffAt(vec2 cell, float size) {
    vec2 middle = (cell + 0.5) * size;
    vec2 ground = middle - uWind;
    float shape = texture2D(uNoise, middle / REPEAT).r;
    float change = texture2D(uNoise, (ground * 0.43 + uChange) / REPEAT).g;
    float edge = smoothstep(uRadius - uDepth, uRadius, length(ground));
    // Without any cover, not even the highest shapes are clouds
    float clear = 1.0 - uCover + 0.16 * (1.0 - min(1.0, uCover * 8.0));
    float above = shape + (change - 0.5) * 0.3 - clear + edge * 1.35;
    float wall = smoothstep(0.3, 0.85, edge);
    float height = floor(clamp(mix(above * 9.0, shape * 4.0, wall), 0.0, 3.0));
    return Puff(step(0.0, above), height, wall, ground, cell, above);
}

/**
 * How much of a block is left, 0 to 1. Clouds don't open in a clean circle: their thin parts go first, and the
 * thickest hold out longest. Nearly every block is whole or gone, because many half ones look like static. The wall never opens.
 */
float leftOf(Puff puff) {
    float gone = uGone;
    for (int i = 0; i < ${MOST_GUSTS}; i++) {
        vec4 gust = uGusts[i];
        if (gust.w > 0.0) gone = max(gone, gust.w * (1.0 - smoothstep(0.35, 1.0, distance(puff.ground, gust.xy) / gust.z)));
    }
    float hold = mix(hash(puff.cell), clamp(puff.above * 2.2, 0.0, 1.0), 0.88);
    float left = 1.0 - clamp((gone * 1.08 - hold) / 0.08, 0.0, 1.0);
    return max(left, step(0.35, puff.wall));
}

Puff puffOver(vec2 ground, float size) {
    vec2 at = (ground + uWind) / size;
    Puff puff = puffAt(floor(at), size);
    if (puff.there > 0.5) {
        // Blocks shrink away and grow back, like the ground does when switching worlds
        vec2 fromMiddle = abs(fract(at) - 0.5);
        puff.there = step(max(fromMiddle.x, fromMiddle.y), leftOf(puff) * 0.501 - 0.0005);
    }
    return puff;
}

/** The clouds over a spot. Colour is multiplied by its opacity already. */
vec4 clouds(vec2 ground, float size) {
    Puff puff = puffOver(ground, size);
    if (puff.there < 0.5) return vec4(0.0);

    // Shaded like the ground of a Minecraft map: brighter than what's north of it when higher, darker when lower
    Puff north = puffAt(puff.cell - vec2(0.0, 1.0), size);
    float northern = north.there > 0.5 ? north.height : -1.0;
    float slope = clamp(puff.height - northern, -1.0, 1.0);

    vec3 colour = mix(uShade, uLit, mix(0.72, 0.4, puff.wall) + puff.height * mix(0.1, 0.17, puff.wall) + slope * 0.2);
    colour = mix(colour, uFar, smoothstep(0.0, 0.9, (length(puff.ground) - uRadius) / uRadius));
    colour *= mix(vec3(1.0), vec3(0.37, 0.41, 0.49), uGrey);
    // At night a little darker than the ground, or the wall would outshine the world
    colour *= uTint * mix(0.68, 1.0, uTint.r);

    float glow = step(0.988, hash(puff.cell)) * puff.wall;
    glow *= pow(0.5 + 0.5 * sin(uTime * (0.4 + hash(puff.cell + 7.0)) + hash(puff.cell + 3.0) * 6.28), 3.0);
    colour = mix(colour, uSpark.rgb, glow * uSpark.a);

    float flash = uStrikeLight * exp(-length(puff.ground - uStrike) / uResolution / 170.0);
    colour += vec3(0.55, 0.62, 0.8) * flash;

    float solid = uCloud * (0.82 + puff.height * 0.06);
    float opacity = mix(solid, 1.0, puff.wall);
    return vec4(colour * opacity, opacity);
}

float shadow(vec2 ground, float size) {
    // The sun is in the north-west, and the clouds are high
    Puff puff = puffOver(ground - vec2(34.0, 46.0) - uResolution * 5.0, size);
    return puff.there * (1.0 - puff.wall);
}

/** Drops falling past the screen. Each column has its own speed. */
float drops(vec2 px, float width, float height, float speed) {
    px.x += px.y * 0.16;
    float column = floor(px.x / width);
    float start = hash(vec2(column, width));
    float y = px.y / height - uTime * speed * (0.85 + start * 0.3) + start * 17.0;
    float id = hash(vec2(column, floor(y)));
    float there = step(id, 0.25 + uRain * 0.6);
    float inColumn = step(abs(fract(px.x / width) * width - 2.0 - id * (width - 4.0)), 0.75);
    // Brightest at its front
    float along = fract(y);
    return there * inColumn * smoothstep(0.55, 1.0, along);
}

/** Drops that hit the ground: a dot that opens into four. */
float splashes(vec2 px) {
    vec2 cell = floor(px / 34.0);
    float turn = uTime * 1.7 + hash(cell) * 9.0;
    vec2 spot = 6.0 + 22.0 * vec2(hash(cell + floor(turn) * 3.1), hash(cell + floor(turn) * 5.7 + 11.0));
    vec2 from = abs(floor((px - cell * 34.0 - spot) / 2.0));
    float age = fract(turn) * 2.6;
    if (age > 1.0) return 0.0;
    return step(abs(from.x + from.y - floor(age * 3.0)), 0.1) * (1.0 - age);
}

/** A jagged line down to where it strikes. */
float bolt(vec2 px, vec2 target, float size) {
    float up = (target.y - px.y) / size;
    if (up < 0.0 || up > 1.0) return 0.0;
    float part = up * 9.0;
    float bend = mix(hash(vec2(floor(part), uStrikeSeed)), hash(vec2(floor(part) + 1.0, uStrikeSeed)), fract(part)) - 0.5;
    // It ends exactly on its target
    float x = target.x + bend * size * 0.3 * smoothstep(0.0, 0.15, up) + up * size * (uStrikeSeed - 0.5) * 0.5;
    float away = abs(px.x - floor(x / 2.0) * 2.0);
    return step(away, 1.6) + 0.45 * exp(-away / 7.0) * smoothstep(1.0, 0.8, up);
}

vec4 over(vec4 below, vec3 colour, float opacity) {
    return vec4(colour * opacity, opacity) + below * (1.0 - opacity);
}

void main() {
    vec2 px = vec2(gl_FragCoord.x, uSize.y - gl_FragCoord.y);
    vec2 ground = uCenter + (px - uSize * 0.5) * uResolution;

    // Between two whole zoom levels, larger blocks fade into smaller ones
    float level = max(0.0, log2(uResolution * SMALLEST / BLOCK));
    float size = BLOCK * exp2(floor(level));
    float next = fract(level);

    vec4 sky = clouds(ground, size);
    float shade = shadow(ground, size);
    if (next > 0.001) {
        sky = mix(sky, clouds(ground, size * 2.0), next);
        shade = mix(shade, shadow(ground, size * 2.0), next);
    }
    // Rain and gloom stay inside the world
    float inside = 1.0 - smoothstep(uRadius - uDepth * 0.7, uRadius - uDepth * 0.2, length(ground));

    vec4 result = vec4(0.0);
    result = over(result, vec3(0.05, 0.08, 0.15), uGloom * inside);
    result = over(result, vec3(0.02, 0.04, 0.10), shade * uShadow * (1.0 - uGloom));

    vec2 target = (uStrike - uCenter) / uResolution + uSize * 0.5;
    float lit = uStrikeLight * inside * (0.10 + 0.55 * exp(-length(px - target) / 120.0));
    result.rgb += vec3(0.72, 0.8, 1.0) * lit;

    vec2 moving = floor(px - uPan);
    vec3 water = vec3(0.66, 0.78, 0.96) * mix(uTint, vec3(1.0), 0.35);
    if (uRain > 0.01) result = over(result, water, splashes(moving) * uRain * inside * 0.75 * smoothstep(3.0, 1.0, uResolution));

    result = sky + result * (1.0 - sky.a);

    if (uRain > 0.01) {
        float falling = drops(moving, 13.0, 74.0, 9.0) * 0.5 + drops(moving + 71.0, 21.0, 118.0, 8.0) * 0.42;
        result = over(result, water, min(falling, 0.7) * smoothstep(0.0, 0.3, uRain) * inside);
    }
    if (uStrikeLight > 0.0) {
        float line = bolt(px, target, mix(280.0, 110.0, smoothstep(0.5, 8.0, uResolution)));
        result.rgb += vec3(0.86, 0.92, 1.0) * line * smoothstep(0.0, 0.35, uStrikeLight);
    }
    gl_FragColor = min(result, 1.0) * uFade;
}
`;
