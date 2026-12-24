/** Low fog that lies in some places and not in others, in blocks. How much there is depends on `cover`, 0 to 1. */
export const MIST = `
float mist(float cover) {
    vec2 at = (floor(ground_ / size_ * 2.0) + 0.5) * size_ / 2.0;
    float bank = texture2D(uNoise, (at * 0.55 + uTime * vec2(4.0, 1.0)) / REPEAT).r;
    float wisp = texture2D(uNoise, (at * 1.7 - uTime * vec2(6.0, -2.0)) / REPEAT).g;
    float thick = bank * 0.75 + wisp * 0.35 - (1.0 - cover);
    // In a few steps, like everything made of blocks
    return floor(clamp(thick * 3.2, 0.0, 1.0) * 5.0 + 0.5) / 5.0;
}`;

/**
 * Up to seven animals that cross the view together. `lap` is where, how long already (in seconds), and a number that's
 * different for each flock. Gives their colour, and how much of them there is.
 */
export const FLOCK = `
vec4 flock(vec4 lap, float many, float scale, float speed, float apart, float flutter, float up, float down) {
    if (lap.z < 0.0) return vec4(0.0);
    vec2 at = (ground_ - lap.xy) / uResolution;
    float facing = lap.w < 0.5 ? 1.0 : -1.0;
    at.x *= facing;
    at -= vec2(lap.z * speed - uSize.x * 0.75, (lap.w - 0.5) * 60.0 * sin(lap.z * 0.5));
    // Most of the view is far from them
    if (abs(at.x) > apart * 5.0 || abs(at.y) > apart * 5.0) return vec4(0.0);
    vec4 seen = vec4(0.0);
    for (int i = 0; i < 7; i++) {
        float id = float(i);
        if (id >= many) break;
        float own = hash(vec2(id, floor(lap.w * 997.0)));
        float side = mod(id, 2.0) < 0.5 ? 1.0 : -1.0;
        float row = floor((id + 1.0) / 2.0);
        vec2 place = vec2(-row * apart, side * row * apart * 0.8) + (own - 0.5) * apart * 0.5;
        place.y += sin(lap.z * (1.6 + own) + own * 20.0) * flutter;
        float flap = step(0.5, fract(lap.z * (2.6 + own) + own));
        vec4 one = sprite(mix(up, down, flap), (at - place) / scale + 8.0);
        seen = mix(seen, one, one.a);
    }
    return seen;
}`;

/** Pairs of eyes in the dark, which look around for a while and close again. */
export const EYES = `
float eyes(vec2 px, float share) {
    vec2 cell = floor(px / 88.0);
    float turns = uTime / 9.0 + hash(cell) * 9.0;
    vec2 id = cell + floor(turns) * 2.3;
    if (hash(id + 6.0) > share) return 0.0;
    float age = fract(turns) * 9.0;
    vec2 from = floor((px - cell * 88.0 - 14.0 - floor(vec2(hash(id), hash(id + 4.0)) * 60.0)) / 2.0);
    float open_ = smoothstep(0.5, 0.8, age) * smoothstep(6.5, 6.2, age) * (1.0 - step(abs(age - 3.4), 0.09));
    float eye = max(step(abs(from.x + 3.5), 1.0), step(abs(from.x - 2.5), 1.0));
    return eye * step(abs(from.y), 0.1) * open_;
}`;
