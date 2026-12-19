/**
 * Rollback's theme: an original loop played on note-block instruments.
 *
 * Four bars of eighth notes (32 steps) in F# major over I–vi–IV–V. Notes are
 * note-block clicks: 0 = F#3, 12 = F#4, 24 = F#5. Each act turns on more
 * layers, so the music grows as the world is restored.
 */

interface ThemeLayer {
    name: string;
    /** Sound key from the asset manifest. */
    sound: string;
    volume: number;
    /** For each of the 32 steps, the notes to play (or none). */
    steps: Array<number[] | undefined>;
}

const THEME_BPM = 112;
const THEME_STEPS = 32;

/** Chord roots and thirds/fifths for each bar, in note-block clicks. */
const CHORDS: number[][] = [
    [0, 4, 7], // F#
    [9, 12, 16], // D#m
    [5, 9, 12], // B
    [7, 11, 14], // C#
];

function layer(name: string, sound: string, volume: number, notesAt: (bar: number, beat: number) => number[] | undefined): ThemeLayer {
    const steps: Array<number[] | undefined> = [];
    for (let step = 0; step < THEME_STEPS; step++) steps.push(notesAt(Math.floor(step / 8), step % 8));
    return { name, sound, volume, steps };
}

const ARPEGGIO_SHAPE = [0, 1, 2, 3, 2, 1, 2, 1];

const THEME_LAYERS: ThemeLayer[] = [
    // Act I: a soft harp arpeggio and a bass on the downbeats.
    layer("harp", "note.harp", 0.35, (bar, beat) => {
        const chord = CHORDS[bar];
        const shape = ARPEGGIO_SHAPE[beat];
        return [shape === 3 ? chord[0] + 12 : chord[shape] + 12];
    }),
    layer("bass", "note.bass", 0.5, (bar, beat) => (beat === 0 || beat === 4 ? [CHORDS[bar][0]] : undefined)),
    // Act II: drums come in.
    layer("drums", "note.bd", 0.45, (_bar, beat) => (beat === 0 || beat === 4 ? [6] : undefined)),
    layer("hat", "note.hat", 0.2, (_bar, beat) => (beat % 2 === 1 ? [18] : undefined)),
    layer("snare", "note.snare", 0.25, (_bar, beat) => (beat === 2 || beat === 6 ? [12] : undefined)),
    // Act III: a bell melody on top.
    layer("bell", "note.bell", 0.3, (bar, beat) => {
        const melody = [
            [4, undefined, 7, undefined, 9, 7, undefined, 4],
            [12, undefined, 11, 9, undefined, 7, undefined, undefined],
            [9, undefined, 7, undefined, 5, 4, undefined, 2],
            [7, undefined, 11, undefined, 14, undefined, 11, undefined],
        ];
        const note = melody[bar][beat];
        return note === undefined ? undefined : [note];
    }),
    // Act IV: chimes sparkle on the off-beats for the reveal.
    layer("chime", "note.chime", 0.18, (bar, beat) => (beat === 3 || beat === 7 ? [CHORDS[bar][2] + 7] : undefined)),
];

/** Which layers play in each act (1–4). */
const ACT_LAYERS: Record<number, string[]> = {
    1: ["harp", "bass"],
    2: ["harp", "bass", "drums", "hat", "snare"],
    3: ["harp", "bass", "drums", "hat", "snare", "bell"],
    4: ["harp", "bass", "drums", "hat", "snare", "bell", "chime"],
};

export { ACT_LAYERS, THEME_BPM, THEME_LAYERS, THEME_STEPS };
export type { ThemeLayer };
