import { mcSound } from "@/components/features/rollback/lib/mc-assets.ts";

import { THEME_BPM, THEME_LAYERS, THEME_STEPS } from "./theme.ts";
import type { ThemeLayer } from "./theme.ts";

const MUTE_KEY = "rollback-muted";

interface PlayOptions {
    /** Playback rate; 1 is the sample's own pitch. */
    pitch?: number;
    volume?: number;
    /** Seconds from now. */
    delay?: number;
}

/** Note-block pitch: 0 is F#3 (rate 0.5), 12 is F#4 (rate 1), 24 is F#5 (rate 2). */
function noteRate(note: number): number {
    return 2 ** ((note - 12) / 12);
}

/**
 * Plays Rollback's sounds with the Web Audio API. Nothing loads or plays until
 * unlock() runs from a user gesture (browsers require it), and everything is
 * silent while muted.
 */
class RollbackAudio {
    private context: AudioContext | null = null;
    private master: GainNode | null = null;
    private buffers = new Map<string, Promise<AudioBuffer | null>>();
    /** When each failed sound may be tried again. */
    private retryAt = new Map<string, number>();
    private muted = false;
    private themeTimer: number | null = null;
    private themeStep = 0;
    private nextStepTime = 0;
    private layers = new Set<string>();
    private listeners = new Set<(muted: boolean) => void>();

    constructor() {
        if (typeof window !== "undefined") this.muted = window.localStorage.getItem(MUTE_KEY) === "1";
    }

    get isMuted(): boolean {
        return this.muted;
    }

    get isUnlocked(): boolean {
        return this.context !== null;
    }

    /**
     * Call from every click, tap or key press. Safe to call many times: it also wakes the
     * audio back up after iOS pauses it (screen lock, a call, a press it didn't count).
     */
    unlock(): void {
        if (typeof window === "undefined") return;
        if (!this.context) {
            // Play through the iPhone's silent switch, like video does; the mute button still works.
            const session = (navigator as Navigator & { audioSession?: { type: string } }).audioSession;
            if (session) session.type = "playback";
            const Context = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
            if (!Context) return;
            this.context = new Context();
            this.master = this.context.createGain();
            this.master.gain.value = this.muted ? 0 : 0.8;
            this.master.connect(this.context.destination);
            this.preload(["ui.click", "ui.pop", "ui.toast", ...THEME_LAYERS.map((layer) => layer.sound)]);
        }
        // iOS also has an "interrupted" state, so resume from anything but running.
        if (this.context.state !== "running") this.context.resume().catch(() => {});
    }

    /** Pauses all sound, e.g. while the tab is hidden. The next unlock() resumes it. */
    suspend(): void {
        if (this.context?.state === "running") this.context.suspend().catch(() => {});
    }

    setMuted(muted: boolean): void {
        this.muted = muted;
        window.localStorage.setItem(MUTE_KEY, muted ? "1" : "0");
        if (this.master && this.context) this.master.gain.setTargetAtTime(muted ? 0 : 0.8, this.context.currentTime, 0.05);
        this.listeners.forEach((listener) => listener(muted));
    }

    onMuteChange(listener: (muted: boolean) => void): () => void {
        this.listeners.add(listener);
        return () => this.listeners.delete(listener);
    }

    preload(keys: string[]): void {
        keys.forEach((key) => void this.load(key));
    }

    private load(key: string): Promise<AudioBuffer | null> {
        const cached = this.buffers.get(key);
        if (cached) return cached;
        // A sound that just failed stays silent for a while instead of being refetched on every beat.
        if ((this.retryAt.get(key) ?? 0) > Date.now()) return Promise.resolve(null);
        const url = mcSound(key);
        const context = this.context;
        const promise = url && context
            ? fetch(url)
                .then((response) => {
                    if (!response.ok) throw new Error(`${response.status} for ${url}`);
                    return response.arrayBuffer();
                })
                .then((bytes) => context.decodeAudioData(bytes))
                .catch(() => {
                    // Try again in 30 seconds, so a flaky connection doesn't silence this sound for good.
                    this.buffers.delete(key);
                    this.retryAt.set(key, Date.now() + 30_000);
                    return null;
                })
            : Promise.resolve(null);
        if (context) this.buffers.set(key, promise);
        return promise;
    }

    /** Plays a sound by its key, e.g. "ui.click". Does nothing before unlock(). */
    play(key: string, { pitch = 1, volume = 1, delay = 0 }: PlayOptions = {}): void {
        const context = this.context;
        const master = this.master;
        if (!context || !master || this.muted) return;
        void this.load(key).then((buffer) => {
            if (!buffer) return;
            this.start(buffer, Math.max(context.currentTime, context.currentTime + delay), pitch, volume);
        });
    }

    /** Plays a note-block note (0–24) on an instrument, e.g. "note.harp". */
    note(instrument: string, note: number, options: Omit<PlayOptions, "pitch"> = {}): void {
        this.play(instrument, { ...options, pitch: noteRate(note) });
    }

    private start(buffer: AudioBuffer, when: number, pitch: number, volume: number): void {
        if (!this.context || !this.master) return;
        const source = this.context.createBufferSource();
        source.buffer = buffer;
        source.playbackRate.value = pitch;
        const gain = this.context.createGain();
        gain.gain.value = volume;
        source.connect(gain).connect(this.master);
        source.start(when);
    }

    /** Turns theme layers on for an act: each act adds to the ones before. */
    setThemeLayers(names: string[]): void {
        this.layers = new Set(names);
        if (!this.themeTimer && this.context) this.startTheme();
    }

    private startTheme(): void {
        const context = this.context;
        if (!context) return;
        const stepSeconds = 60 / THEME_BPM / 2;
        this.nextStepTime = context.currentTime + 0.1;
        this.themeStep = 0;

        // Schedules notes a little ahead of time so timers jittering doesn't make the beat uneven.
        const tick = () => {
            // Timers slow down in background tabs: skip the missed beats rather than play them all at once.
            if (this.nextStepTime < context.currentTime) this.nextStepTime = context.currentTime + 0.05;
            while (this.nextStepTime < context.currentTime + 0.25) {
                if (!this.muted) {
                    for (const layer of THEME_LAYERS) {
                        if (this.layers.has(layer.name)) this.scheduleStep(layer, this.themeStep, this.nextStepTime);
                    }
                }
                this.themeStep = (this.themeStep + 1) % THEME_STEPS;
                this.nextStepTime += stepSeconds;
            }
        };
        tick();
        this.themeTimer = window.setInterval(tick, 50);
    }

    private scheduleStep(layer: ThemeLayer, step: number, when: number): void {
        const notes = layer.steps[step];
        if (!notes) return;
        void this.load(layer.sound).then((buffer) => {
            if (!buffer || !this.context) return;
            for (const note of notes) this.start(buffer, Math.max(when, this.context.currentTime), noteRate(note), layer.volume);
        });
    }

    stopTheme(): void {
        if (this.themeTimer) window.clearInterval(this.themeTimer);
        this.themeTimer = null;
        this.layers.clear();
    }
}

const rollbackAudio = new RollbackAudio();

export { noteRate, rollbackAudio };
