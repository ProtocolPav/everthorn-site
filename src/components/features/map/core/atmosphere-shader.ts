import { effectPieces } from "@/components/features/map/core/effects/index.ts";
import { CLIMATE_SIDE } from "@/components/features/map/lib/climate.ts";
import { effectOf, type EffectId } from "@/components/features/map/lib/effects.ts";
import { MOST_GUSTS } from "@/components/features/map/lib/gusts.ts";
import { CELL, CELLS, WORLD_START } from "@/components/features/map/lib/light-map.ts";
import { SHEET, SPRITE } from "@/components/features/map/lib/sprites.ts";

/** A cloud is made of blocks this wide, like in Minecraft. */
const CLOUD_BLOCK = 12;
/** Cells along each side of the noise picture. */
export const NOISE_SIDE = 512;
/** After this many blocks the noise starts over. */
export const NOISE_REPEAT = CLOUD_BLOCK * NOISE_SIDE;
/** Storm fronts have the shape of the clouds, this many times larger. */
export const FRONT_SCALE = 4;
/** The highest part of that shape is a front. */
export const FRONT_FROM = 0.64;

export const VERTEX_SHADER = `
attribute vec2 corner;
void main() { gl_Position = vec4(corner, 0.0, 1.0); }
`;

/** What only effects need. */
const EFFECT_TOOLS = `
uniform sampler2D uTowns;   // How brightly the towns are lit
uniform sampler2D uSprites;
/** The spot that's being drawn, and how large the clouds' blocks are. */
vec2 ground_;
float size_;

float townAt(vec2 ground) {
    return texture2D(uTowns, (ground - ${WORLD_START.toFixed(1)}) / ${(CELL * CELLS).toFixed(1)}).r;
}

/**
 * Whether this spot is at most "reach" blocks away from a place in the world. Ask before calling anything that's only seen
 * around it: without a graphics card, leaving a function early saves nothing.
 */
bool isNear(vec2 place, float reach) {
    vec2 away = abs(ground_ - place);
    return max(away.x, away.y) < reach;
}

/** One pixel of a sprite. "at" goes from 0 to ${SPRITE} in both directions. */
vec4 sprite(float place, vec2 at) {
    vec2 pixel = floor(at);
    if (min(pixel.x, pixel.y) < 0.0 || max(pixel.x, pixel.y) > ${(SPRITE - 1).toFixed(1)}) return vec4(0.0);
    return texture2D(uSprites, (pixel + vec2(place * ${SPRITE.toFixed(1)}, 0.0) + 0.5) / vec2(${(SHEET * SPRITE).toFixed(1)}, ${SPRITE.toFixed(1)}));
}
`;

/**
 * Everything above the ground, drawn at once. Positions are in blocks, with z down like in Minecraft. The result
 * covers the ground, except for light, which is only added to it. `effects` are the ones that can be seen right now.
 */
export function fragmentShader(effects: readonly EffectId[]) {
    const pieces = effectPieces(effects);
    const hasEffects = effects.length > 0;
    const needsTowns = effects.some((id) => effectOf(id).needsTowns);
    return `
precision highp float;

uniform sampler2D uNoise;
uniform sampler2D uClimate; // Red is cold, green is dry, blue is water
uniform vec2 uSize;        // The screen, in px
uniform float uSharpness;  // Drawn px per px of the screen
uniform vec2 uCenter;      // The block in the middle
uniform float uResolution; // Blocks per px
uniform vec2 uWind;        // How far the clouds have moved, in blocks
uniform vec2 uChange;      // Moves slower, so clouds also change shape
uniform float uTime;
uniform float uFade;

uniform float uCover;
uniform float uGloom;
uniform float uGrey;
uniform float uRain;
uniform float uStorm;      // From even clouds to a few huge fronts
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
uniform float uStrikeAge;   // In seconds
uniform float uStrikeSeed;

const float CLIMATE_SIDE = ${CLIMATE_SIDE.toFixed(1)};
const float FRONT_SCALE = ${FRONT_SCALE.toFixed(1)};
const float FRONT_FROM = ${FRONT_FROM.toFixed(3)};
const float REPEAT = ${NOISE_REPEAT.toFixed(1)};
const float BLOCK = ${CLOUD_BLOCK.toFixed(1)};
/** Smaller than this many px, blocks are only noise. Then larger ones take over. */
const float SMALLEST = 6.0;

${hasEffects ? EFFECT_TOOLS : ""}
${pieces.uniforms}

/**
 * Rain, flakes, petals and the like are a few px large, but each has its place in the world. Zooming makes them larger or
 * smaller along with the land. Before that goes too far, others of the right size take over.
 */
float unit_;   // Blocks for each of their px
float larger_; // How many of those twice as large are there, 0 to 1
/** Draws them, already mixed. "draw" takes a place in their px and gives a vec4. */
#define ANCHORED(name, draw) vec4 name = vec4(0.0); if (larger_ < 1.0) name = draw(floor(ground / unit_)) * (1.0 - larger_); if (larger_ > 0.0) name += draw(floor(ground / unit_ * 0.5)) * larger_;

float hash(vec2 p) {
    vec3 q = fract(vec3(p.xyx) * 0.1031);
    q += dot(q, q.yzx + 33.33);
    return fract((q.x + q.y) * q.z);
}

/** A plus sign made of pixels of 2 px, with its middle at 0. Without arms it's a single pixel. */
float plus(vec2 from, float arms) {
    vec2 away = abs(floor(from / 2.0));
    return step(min(away.x, away.y), 0.1) * step(max(away.x, away.y), arms + 0.1);
}

/** Like "over", for a colour that's multiplied by its opacity already. Without any opacity it only adds light. */
vec4 onTop(vec4 below, vec4 seen, float amount) {
    return seen * amount + below * (1.0 - seen.a * amount);
}

vec4 over(vec4 below, vec3 colour, float opacity) {
    return vec4(colour * opacity, opacity) + below * (1.0 - opacity);
}

${pieces.functions}

/** One block of cloud. */
struct Puff {
    float there;
    float height; // 0 to 3
    float wall;   // How much it belongs to the border, 0 to 1
    vec2 ground;  // The spot below its middle
    vec2 cell;
    float above;  // How far its middle is inside the cloud
    float core;   // How deep inside a storm front, 0 to 1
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
    float core = 0.0;
    if (uStorm > 0.0) {
        float front = texture2D(uNoise, middle / REPEAT / FRONT_SCALE).r + (shape - 0.5) * 0.2 + (change - 0.5) * 0.08 - FRONT_FROM;
        above = mix(above, front + edge * 1.35, uStorm);
        core = clamp(front * 7.0, 0.0, 1.0) * uStorm;
    }
${pieces.shape}
    float wall = smoothstep(0.3, 0.85, edge);
    float height = floor(clamp(mix(above * 9.0, shape * 4.0, wall), 0.0, 3.0));
    return Puff(step(0.0, above), height, wall, ground, cell, above, core);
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

/** How far under a storm front a spot is, 0 to 1, with a soft edge. */
float underFront(vec2 ground) {
    return smoothstep(FRONT_FROM - 0.1, FRONT_FROM + 0.14, texture2D(uNoise, (ground + uWind) / REPEAT / FRONT_SCALE).r);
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
    vec3 grey = vec3(0.37, 0.41, 0.49);
    // Fronts are light at their edges and nearly black in the middle, so they look tall
    if (uStorm > 0.0) grey = mix(grey, mix(vec3(0.60, 0.64, 0.72), vec3(0.10, 0.12, 0.20), max(puff.core, puff.wall * 0.6)), uStorm);
    colour *= mix(vec3(1.0), grey, uGrey);
    // At night a little darker than the ground, or the wall would outshine the world
    colour *= uTint * mix(0.68, 1.0, uTint.r);

    float glow = step(0.988, hash(puff.cell)) * puff.wall;
    glow *= pow(0.5 + 0.5 * sin(uTime * (0.4 + hash(puff.cell + 7.0)) + hash(puff.cell + 3.0) * 6.28), 3.0);
    colour = mix(colour, uSpark.rgb, glow * uSpark.a);

    // Lit from within, block by block: the thick parts glow most
    float flash = uStrikeLight * exp(-length(puff.ground - uStrike) / uResolution / 130.0);
    colour += vec3(0.62, 0.60, 0.95) * flash * (0.5 + 0.3 * puff.height) * (1.0 - puff.wall * 0.6);

${pieces.cloud}

    float solid = uCloud * (0.82 + puff.height * 0.06 + puff.core * 0.18);
    float opacity = mix(solid, 1.0, puff.wall);
    return vec4(colour * opacity, opacity);
}

float shadow(vec2 ground, float size) {
    // The sun is in the north-west, and the clouds are high
    Puff puff = puffOver(ground - vec2(34.0, 46.0) - uResolution * 5.0, size);
    return puff.there * (1.0 - puff.wall);
}

/**
 * One sheet of falling rain, made of pixels of "size" px. Each column has its own speed, and every drop its own place
 * in it. Drops are brightest at their front. All lengths and speeds are in those pixels.
 */
float drops(vec2 px, float size, float width, float gap, float drop, float speed) {
    vec2 at = floor(px / size);
    // Wind from the east, in steps, so the lines stay on the pixels
    at.x += floor(at.y * 0.17);
    float column = floor(at.x / width);
    float own = hash(vec2(column, width));
    float y = at.y - floor(uTime * speed * (0.88 + own * 0.24)) + floor(own * 977.0);
    float row = floor(y / gap);
    float id = hash(vec2(column, row));
    float inColumn = step(abs(at.x - column * width - floor(hash(vec2(row, column)) * width)), 0.1);
    float along = (y - row * gap - floor(id * (gap - drop))) / drop;
    float onDrop = step(0.0, along) * step(along, 0.999);
    return inColumn * onDrop * (0.25 + 0.75 * floor(along * 4.0) / 3.0) * step(id, 0.45 + uRain * 0.55);
}

/**
 * Snow seen from above, like the map: each flake sinks onto its own spot on the land and melts there. It's a plus
 * sign with arms of "longest" pixels, which get shorter on the way down. Its shadow on the ground shows how high it
 * still is. Gives the flake and its shadow.
 */
vec2 settling(vec2 px, float apart, float seconds, float longest) {
    vec2 cell = floor(px / apart);
    float own = hash(cell + apart);
    float turns = uTime / seconds * (0.8 + own * 0.4) + own * 7.0;
    float age = fract(turns);
    vec2 id = cell + floor(turns) * 3.7;
    if (hash(id + 5.0) > 0.35 + uRain * 0.4) return vec2(0.0);
    vec2 spot = apart * vec2(0.2 + 0.4 * hash(id), 0.55 + 0.3 * hash(id + 19.0));
    float height = max(0.0, 1.0 - age / 0.8);
    vec2 above = apart * height * vec2(0.28 + 0.07 * sin(age * 9.0 + own * 6.28), -0.45);
    vec2 from = px - cell * apart - spot;
    float arms = floor(longest * smoothstep(0.0, 0.5, height) + 0.5);
    float seen = smoothstep(0.0, 0.2, age) * smoothstep(1.0, 0.85, age);
    float shadow = plus(from - apart * height * vec2(0.1, 0.05), arms);
    return vec2(plus(from - above, arms), shadow * (1.0 - height * 0.6)) * seen;
}

/** Where drops land: rings on water, and a few pixels jumping up from land. */
float splashes(vec2 px, float water) {
    const float APART = 26.0;
    vec2 cell = floor(px / APART);
    float turn = uTime * 1.5 + hash(cell) * 9.0;
    float age = fract(turn) * mix(3.2, 1.6, water);
    if (age > 1.0) return 0.0;
    vec2 spot = 6.0 + (APART - 12.0) * vec2(hash(cell + floor(turn) * 3.1), hash(cell + floor(turn) * 5.7 + 11.0));
    vec2 from = floor((px - cell * APART - spot) / 2.0);
    float stage = floor(age * 3.0);
    float ring = step(abs(floor(length(from) + 0.5) - stage - 1.0), 0.1);
    float jump = step(abs(abs(from.x) - stage), 0.1) * step(abs(from.y + stage), 0.1);
    return mix(jump, ring * 0.7, water) * (1.0 - age * 0.7);
}

/** How much falls from the clouds onto a spot, seen from afar: a veil that hangs from their lower edges. */
float veil(vec2 ground, float size) {
    float most = 0.0;
    for (int i = 1; i <= 4; i++) {
        float down = float(i) * 11.0;
        Puff puff = puffOver(ground + vec2(0.17, -1.0) * down * uResolution, size);
        most = max(most, puff.there * (1.0 - puff.wall) * (1.15 - float(i) * 0.24));
    }
    return most;
}

/** How far a bolt has bent to the side, at a height of 0 to 1: large bends with smaller ones on top. */
float bendAt(float up, float seed) {
    float bend = 0.0;
    float parts = 5.0;
    float width = 0.2;
    for (int i = 0; i < 3; i++) {
        float part = up * parts;
        float from = hash(vec2(floor(part), seed * 91.0 + parts));
        float to = hash(vec2(floor(part) + 1.0, seed * 91.0 + parts));
        bend += (mix(from, to, fract(part)) - 0.5) * width;
        parts *= 2.3;
        width *= 0.42;
    }
    return bend;
}

/** One arm of a bolt: its white middle and the light around it. Both are 0 outside its heights. */
vec2 arm(vec2 at, float size, float pixel, float lean, float seed, float from, float to, float thick) {
    float up = -at.y / size;
    if (up < from || up > to) return vec2(0.0);
    // Branches start on the bolt itself, so all of it hangs together
    float here = (bendAt(up, seed) - bendAt(to, seed) + lean * (up - to)) * size;
    float above = up + pixel / size;
    float next = (bendAt(above, seed) - bendAt(to, seed) + lean * (above - to)) * size;
    // From this row to the next, so bends have no gaps
    float away = max(0.0, max(min(here, next) - at.x, at.x - max(here, next)));
    return vec2(step(away, thick), exp(-away / (4.0 * pixel)));
}

/** Lightning from above down to where it strikes, with branches that end in the air. */
vec2 bolt(vec2 px, vec2 target, float size) {
    float pixel = 2.0;
    vec2 at = floor((px - target) / pixel) * pixel;
    float up = -at.y / size;
    // It reaches down within a few frames
    if (up < 0.0 || up > 1.0 || up < 1.0 - uStrikeAge / 0.09) return vec2(0.0);
    float seed = uStrikeSeed;
    float lean = (seed - 0.5) * 0.5;
    float start = bendAt(0.0, seed);
    vec2 most = arm(at - vec2((bendAt(1.0, seed) - start + lean) * size, 0.0), size, pixel, lean, seed, 0.0, 1.0, pixel * 0.75);
    for (int i = 0; i < 4; i++) {
        float id = float(i) + 1.0;
        float own = hash(vec2(id, seed * 57.0));
        float top = 0.9 - id * 0.17 + own * 0.08;
        float side = mod(id, 2.0) < 0.5 ? 1.0 : -1.0;
        float along = (bendAt(top, seed) - start + lean * top) * size;
        vec2 branch = arm(at - vec2(along, 0.0), size, pixel, lean + side * (0.5 + own * 0.7), seed + id, top - 0.14 - own * 0.16, top, 0.1);
        most = max(most, branch * vec2(0.75, 0.5));
    }
    return most * smoothstep(1.0, 0.75, up);
}

/** What a strike does to the ground: a ring of dust and sparks that fly off. */
float burst(vec2 px, vec2 target) {
    float age = uStrikeAge / 0.55;
    if (age > 1.0) return 0.0;
    vec2 at = floor((px - target) / 2.0);
    // Seen a little from the side, like the bolt
    float ring = length(at * vec2(1.0, 1.6));
    float reach = 3.0 + 15.0 * sqrt(age);
    float turn = floor(atan(at.y, at.x) * 3.5);
    float spark = step(0.55, hash(vec2(turn, uStrikeSeed * 31.0))) * step(abs(ring - reach * (0.6 + hash(vec2(turn, 4.0)))), 1.2);
    return max(spark, step(abs(ring - reach), 0.6) * 0.45) * (1.0 - age);
}

/** Splashes on land, and rings on water. */
vec4 splashesAt(vec2 at) { return vec4(splashes(at, 0.0), splashes(at, 1.0), 0.0, 0.0); }

/** Rain, large drops that are only seen from close up, flakes, and the shadows of flakes. */
vec4 fallingAt(vec2 at) {
    float rain = max(drops(at + 71.0, 1.0, 9.0, 34.0, 8.0, 420.0) * 0.4, drops(at, 1.0, 17.0, 62.0, 15.0, 620.0) * 0.62);
    float large = drops(at + 33.0, 2.0, 21.0, 66.0, 12.0, 440.0) * 0.62;
    if (uResolution > 7.0) return vec4(rain, large, 0.0, 0.0);
    vec2 flake = settling(at, 23.0, 5.0, 0.0) * 0.8;
    flake = max(flake, settling(at + 47.0, 43.0, 6.0, 1.0));
    flake = max(flake, settling(at + 11.0, 71.0, 7.0, 2.0));
    return vec4(rain, large, flake);
}

void main() {
    vec2 px = vec2(gl_FragCoord.x, uSize.y * uSharpness - gl_FragCoord.y) / uSharpness;
    vec2 ground = uCenter + (px - uSize * 0.5) * uResolution;

    float zoom = log2(uResolution);
    unit_ = exp2(floor(zoom + 0.001));
    larger_ = smoothstep(0.35, 0.65, fract(zoom + 0.001));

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
    float front = uStorm > 0.0 ? underFront(ground) * uStorm : 0.0;
    // In a storm it's dark under the fronts, and hardly anywhere else
    result = over(result, vec3(0.05, 0.08, 0.15), uGloom * inside * mix(1.0, mix(0.4, 1.3, front), uStorm));
    result = over(result, vec3(0.02, 0.04, 0.10), shade * uShadow * (1.0 - uGloom));
${hasEffects ? `
    vec3 land = texture2D(uClimate, ground / CLIMATE_SIDE + 0.5).rgb;
    float town = ${needsTowns ? "townAt(ground)" : "0.0"};
    ground_ = ground;
    size_ = size;` : ""}
${pieces.ground}
    vec2 target = (uStrike - uCenter) / uResolution + uSize * 0.5;
    // In blocks, brightest where it strikes. The rest of the view only gets a little of it
    float fromStrike = length(floor((px - target) / 6.0) * 6.0);
    float lit = uStrikeLight * inside * (0.07 + 0.5 * exp(-fromStrike / 90.0));
    result.rgb += vec3(0.70, 0.74, 1.0) * lit;
    // The ground glows for a while
    float ember = exp(-fromStrike / 9.0) * smoothstep(2.6, 0.1, uStrikeAge) * inside;
    result.rgb += vec3(1.0, 0.45, 0.15) * ember * 0.8;

    if (uRain < 0.01) {
        result = sky + result * (1.0 - sky.a);
    } else {
        vec3 climate = texture2D(uClimate, ground / CLIMATE_SIDE + 0.5).rgb;
        float snow = climate.r * inside;
        float wet = (1.0 - climate.r) * (1.0 - climate.g) * inside;
        vec3 light = mix(uTint, vec3(1.0), 0.35);
        vec3 water = vec3(0.70, 0.82, 1.0) * light;
        float strength = smoothstep(0.0, 0.4, uRain);
        float near = smoothstep(3.0, 1.0, uResolution);

        if (near > 0.0) {
            ANCHORED(splash, splashesAt)
            result = over(result, water, (climate.b > 0.5 ? splash.y : splash.x) * strength * wet * near * 0.8);
        }
        result = sky + result * (1.0 - sky.a);

        // It rains everywhere. From afar most of it hangs from the clouds, or it would only be lines over the screen
        float afar = smoothstep(1.2, 3.0, uResolution);
        float hanging = afar > 0.0 ? veil(ground, size) * (1.0 - sky.a) : 0.0;
        float amount = mix(1.0, max(hanging, mix(0.3, 0.75, uStorm)), afar) * strength * mix(1.0, mix(0.75, 1.3, front), uStorm);
        // Heavier and lighter showers move over the land
        float shower = texture2D(uNoise, ground / 1400.0 + uTime * vec2(-0.005, 0.02)).g;
        amount *= mix(0.45, 1.0, shower);

        result = over(result, vec3(0.42, 0.50, 0.63) * light, hanging * afar * strength * wet * 0.34);

        ANCHORED(falling, fallingAt)
        result = over(result, water, max(falling.x, falling.y * near) * amount * wet);
        // Flakes are small, so from afar only the clouds are left
        float close = snow * strength * smoothstep(5.0, 2.0, uResolution);
        result = over(result, vec3(0.13, 0.20, 0.36), falling.w * close * 0.4);
        result = over(result, vec3(1.0) * light, falling.z * close);
    }
    if (uStrikeLight > 0.0) {
        vec2 lightning = bolt(px, target, mix(360.0, 150.0, smoothstep(0.5, 8.0, uResolution)));
        // The bolt itself stays white a little longer than its light
        float shine = smoothstep(0.0, 0.3, uStrikeLight);
        result.rgb += vec3(0.48, 0.42, 1.0) * lightning.y * 0.7 * uStrikeLight;
        result = over(result, vec3(0.95, 0.96, 1.0), lightning.x * shine);
        result = over(result, vec3(1.0, 0.93, 0.8), burst(px, target));
    }
${pieces.sky}
    gl_FragColor = min(result, 1.0) * uFade;
}
`;
}
