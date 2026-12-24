/**
 * How an effect is drawn: pieces of the sky's shader. Each is only part of it while the effect can be seen, so effects
 * cost nothing on all other days. All of them measure in blocks, or draw with `ANCHORED`, so they stay where they are when
 * the map is zoomed. In all of them, `amount` is how much of the effect there is, 0 to 1.
 */
export interface EffectCode {
    /** Functions that the pieces below use. */
    functions?: string;
    /** Functions that several effects share. */
    shared?: string;
    /** Changes where clouds are: `above` is more than 0 inside of one. Knows the block's `middle`, its `cell` and `edge`. */
    shape?: string;
    /** Changes a cloud's `colour`. Knows its `puff`. */
    cloud?: string;
    /** Changes the `result` under the clouds. Both this and `sky` know `ground`, `land` and `town`. */
    ground?: string;
    /** Changes the `result` over the clouds. */
    sky?: string;
}
