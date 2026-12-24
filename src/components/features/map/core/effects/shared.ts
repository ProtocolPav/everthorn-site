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
 * Up to seven animals that fly past the place of their lap together, all in blocks. Halfway through the lap they're right
 * there. Gives their colour, and how much of them there is.
 */
export const FLOCK = `
/** How far a flock is from the place of its lap. */
float flownBy(vec4 lap, float seconds, float speed) {
    return (lap.w < 0.5 ? 1.0 : -1.0) * (lap.z - seconds * 0.5) * speed;
}

vec4 flock(vec4 lap, float seconds, float many, float scale, float speed, float apart, float flutter, float up, float down) {
    vec2 at = ground_ - lap.xy - vec2(flownBy(lap, seconds, speed), 0.0);
    if (lap.w >= 0.5) at.x = -at.x;
    at.y -= (lap.w - 0.5) * apart * 1.5 * sin(lap.z * 0.4);
    vec4 seen = vec4(0.0);
    for (int i = 0; i < 7; i++) {
        float id = float(i);
        if (id >= many) break;
        float own = hash(vec2(id, floor(lap.w * 997.0)));
        float side = mod(id, 2.0) < 0.5 ? 1.0 : -1.0;
        float row = floor((id + 1.0) / 2.0);
        vec2 place = vec2(-row * apart, side * row * apart * 0.8) + (own - 0.5) * apart * 0.5;
        place.y += sin(lap.z * (1.6 + own) + own * 20.0) * flutter;
        float flap = step(0.5, fract(lap.z * (2.2 + own) + own));
        vec4 one = sprite(mix(up, down, flap), (at - place) / scale + 8.0);
        seen = mix(seen, one, one.a);
    }
    // They come out of the distance, and leave into it
    seen.a *= smoothstep(0.0, 2.0, lap.z) * smoothstep(seconds, seconds - 2.0, lap.z);
    return seen;
}`;

/** Pairs of eyes in the dark, which look around for a while and close again. */
export const EYES = `
float eyes(vec2 at, float share) {
    vec2 cell = floor(at / 88.0);
    float turns = uTime / 9.0 + hash(cell) * 9.0;
    vec2 id = cell + floor(turns) * 2.3;
    if (hash(id + 6.0) > share) return 0.0;
    float age = fract(turns) * 9.0;
    vec2 from = floor((at - cell * 88.0 - 14.0 - floor(vec2(hash(id), hash(id + 4.0)) * 60.0)) / 2.0);
    float open_ = smoothstep(0.5, 0.8, age) * smoothstep(6.5, 6.2, age) * (1.0 - step(abs(age - 3.4), 0.09));
    float eye = max(step(abs(from.x + 3.5), 1.0), step(abs(from.x - 2.5), 1.0));
    return eye * step(abs(from.y), 0.1) * open_;
}`;

/** Small lights that rise slowly, and how brightly each of them glows. */
export const MOTES = `
float motes(vec2 at, float apart, float speed, float share, float arms) {
    vec2 rising = at + vec2(sin(uTime * 0.6 + floor(at.x / apart)) * 6.0, uTime * speed);
    vec2 cell = floor(rising / apart);
    float own = hash(cell + 70.0);
    vec2 from = floor(rising - cell * apart) - 5.0 - floor(vec2(hash(cell + 2.0), hash(cell + 6.0)) * (apart - 11.0));
    return step(1.0 - share, own) * plus(from, step(0.9, own) * arms) * (0.5 + 0.5 * sin(uTime * 1.5 + own * 50.0));
}`;
