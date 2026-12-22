import ImageState from "ol/ImageState";
import type OlMap from "ol/Map";
import type { Coordinate } from "ol/coordinate";
import { Icon, type Style } from "ol/style";

import { INTERACTIVE_LAYER_PROPS } from "@/components/features/map/core/map-interaction-context.tsx";
import { FROM_THE_MIDDLE, createTurns, latestPattern } from "@/components/features/map/lib/switch-pattern.ts";
import { ENTRANCE_MS, LONGEST_FRAME_MS, patterOf, pinLook, rippled, type MotionLook } from "@/components/features/map/lib/pin-look.ts";

const EXIT_MS = 380;
const POINT_OUT_MS = 140;
const HOLD_AT_MOST_MS = 1500;
/** Looks are rounded to these, so each style is only made once. */
const SCALE_STEP = 0.04;
const STRETCH_STEP = 0.02;
const LIFT_STEP = 1;
const OPACITY_STEP = 0.05;
const ON_TOP_Z = 5000;

interface Tween {
    value: number;
    target: number;
    /** Starts once the first of its pins can be drawn. */
    waiting?: boolean;
}

/** A pin or group to draw. */
interface Staged {
    /** The pin's id, or one of the group's. */
    id: string;
    kinds: string[];
    /** Its place on the map. */
    at: Coordinate;
    motion?: MotionLook;
}

/** Whether a kind's pins are dropping in, standing on the map, or gone from it. */
export type PinPhase = "arriving" | "here" | "gone";

const roundTo = (value: number, step: number) => Math.round(value / step) * step;

function approach(tween: Tween, change: number): boolean {
    if (tween.value === tween.target) return false;
    const distance = tween.target - tween.value;
    tween.value = Math.abs(distance) <= change ? tween.target : tween.value + Math.sign(distance) * change;
    return true;
}

/**
 * Animates the pins on the map by kind: they drop in one after another from the middle
 * of the screen outwards, leave the same way back, and stand out while their kind is
 * pointed at in the control bar. Pins are drawn on a canvas, so it changes their style each frame.
 */
export class PinStage {
    private map: OlMap | null = null;
    private frame = 0;
    private lastFrame = 0;
    private readonly shown = new Map<string, Tween>();
    private readonly pointedOut = new Map<string, Tween>();
    private readonly styles = new WeakMap<Style, Map<string, Style>>();
    private readonly loading = new WeakSet<Icon>();
    /** Set while pins wait for the ground of a new layer. */
    private held: ReturnType<typeof setTimeout> | undefined;
    private readonly onPhase: (kind: string, phase: PinPhase) => void;
    private ripple: { center: Coordinate; resolution: number; size: number[]; turnOf: (x: number, y: number) => number } | null = null;

    constructor(shownKinds: string[], onPhase: (kind: string, phase: PinPhase) => void) {
        for (const kind of shownKinds) this.shown.set(kind, { value: 0, target: 1, waiting: true });
        this.onPhase = onPhase;
    }

    attach(map: OlMap): () => void {
        this.map = map;
        this.aim();
        this.play();
        return () => {
            this.map = null;
            cancelAnimationFrame(this.frame);
            this.frame = 0;
        };
    }

    show(kind: string, visible: boolean): void {
        const tween = this.shown.get(kind) ?? { value: 0, target: 0 };
        this.shown.set(kind, tween);
        if (tween.target === Number(visible)) return;
        tween.target = Number(visible);
        tween.waiting = visible && tween.value === 0;
        if (visible) {
            // Pins that wait for a new layer come in the layer's order
            if (tween.waiting && this.held === undefined) this.aim();
            this.onPhase(kind, "arriving");
        } else if (tween.value === 0) {
            this.onPhase(kind, "gone");
        }
        this.play();
    }

    pointOut(kind: string | null): void {
        if (kind && !this.pointedOut.has(kind)) this.pointedOut.set(kind, { value: 0, target: 0 });
        for (const [key, tween] of this.pointedOut) tween.target = Number(key === kind);
        this.play();
    }

    /**
     * Lets the pins drop in again, for when the map shows another layer. They wait for `release`, when the
     * layer starts to appear. Players are on all layers, so they stay.
     */
    restart(): void {
        this.aim(latestPattern());
        clearTimeout(this.held);
        // Pins never stay away, even if the layer doesn't come
        this.held = setTimeout(() => this.release(), HOLD_AT_MOST_MS);
        for (const [kind, tween] of this.shown) {
            if (kind === "players") continue;
            const wasLeaving = tween.target === 0 && tween.value > 0;
            tween.value = 0;
            if (wasLeaving) this.onPhase(kind, "gone");
            if (tween.target === 0) continue;
            tween.waiting = true;
            this.onPhase(kind, "arriving");
        }
        this.redraw();
    }

    release(): void {
        if (this.held === undefined) return;
        clearTimeout(this.held);
        this.held = undefined;
        // Only now it's known in which order the layer comes in
        this.aim(latestPattern());
        this.redraw();
    }

    /** A pin's (or a group's) style as it should look right now. */
    dress(style: Style, { id, kinds, at, motion }: Staged): Style | undefined {
        const image = style.getImage();
        if (!(image instanceof Icon)) return style;
        // Its size is only known once it has loaded
        const loaded = image.getImageState() === ImageState.LOADED;
        if (!loaded) this.load(image);

        const distance = this.distanceTo(at);
        const patter = patterOf(id);
        let shown = 0;
        for (const kind of kinds) {
            const tween = this.shown.get(kind);
            if (!tween) continue;
            // The entrance starts once there's something to see, not while the pins are still loading
            if (tween.waiting && loaded && this.held === undefined) {
                tween.waiting = false;
                this.play();
            }
            shown = Math.max(shown, rippled(tween.value, distance, patter));
        }
        const pointedOut = this.pointedOutAmount(kinds);
        // Players never step back for other pins
        const anyPointedOut = kinds.includes("players") ? pointedOut : this.pointedOutAmount(this.pointedOut.keys());
        if (shown === 0) return undefined;
        if (shown === 1 && anyPointedOut === 0 && !motion) return style;
        if (!loaded) return shown === 1 ? style : undefined;

        const look = pinLook({ shown, pointedOut, anyPointedOut, reducedMotion: prefersReducedMotion() });
        const scale = roundTo(look.scale * (motion?.scale ?? 1), SCALE_STEP);
        const stretch = roundTo(look.stretch, STRETCH_STEP);
        const lift = roundTo(look.lift + (motion?.lift ?? 0), LIFT_STEP);
        const opacity = roundTo(look.opacity * (motion?.opacity ?? 1), OPACITY_STEP);
        if (opacity === 0) return undefined;

        const key = `${scale}:${stretch}:${lift}:${opacity}:${look.onTop}`;
        const cached = this.styles.get(style) ?? new Map<string, Style>();
        this.styles.set(style, cached);
        let dressed = cached.get(key);
        if (!dressed) {
            const anchor = image.getAnchor();
            const size = image.getSize();
            if (!anchor || !size) return undefined;
            const icon = image.clone();
            const [scaleX, scaleY] = image.getScaleArray();
            const width = scale * (2 - stretch);
            icon.setScale([scaleX * width, scaleY * scale * stretch]);
            // OpenLayers scales from the anchor, which is a flag's left corner. Keep its middle and its foot in place
            const middle = (size[0] / 2 - anchor[0]) * scaleX;
            const foot = (size[1] - anchor[1]) * scaleY;
            icon.setDisplacement([middle * (1 - width), lift - foot * scale * (1 - stretch)]);
            icon.setOpacity(image.getOpacity() * opacity);
            dressed = style.clone();
            dressed.setImage(icon);
            if (look.onTop) dressed.setZIndex((style.getZIndex() ?? 0) + ON_TOP_Z);
            cached.set(key, dressed);
        }
        return dressed;
    }

    private pointedOutAmount(kinds: Iterable<string>): number {
        return Math.max(0, ...[...kinds].map((kind) => this.pointedOut.get(kind)?.value ?? 0));
    }

    /** Remembers what's on the screen, for the order in which the pins come in. */
    private aim(pattern = FROM_THE_MIDDLE): void {
        const view = this.map?.getView();
        const center = view?.getCenter();
        const size = this.map?.getSize();
        if (!view || !center || !size) return;
        this.ripple = { center, resolution: view.getResolution() ?? 1, size, turnOf: createTurns(pattern, size) };
    }

    /** When it's a pin's turn: 0 for the first ones, 1 for the last. */
    private distanceTo([x, z]: Coordinate): number {
        if (!this.ripple) return 0;
        const { center, resolution, size, turnOf } = this.ripple;
        const left = (x - center[0]) / resolution + size[0] / 2;
        // Minecraft's Z grows southwards, so down the screen
        const top = (z - center[1]) / resolution + size[1] / 2;
        return turnOf(left, top);
    }

    /** OpenLayers only redraws for images it has drawn, and this one isn't yet. */
    private load(image: Icon): void {
        if (this.loading.has(image)) return;
        this.loading.add(image);
        image.listenImageChange(() => this.redraw());
        image.load();
    }

    private play(): void {
        if (this.frame || !this.map) return;
        this.lastFrame = performance.now();
        this.frame = requestAnimationFrame(this.step);
    }

    private readonly step = (now: number) => {
        const elapsed = Math.min(LONGEST_FRAME_MS, Math.max(0, now - this.lastFrame));
        this.lastFrame = now;
        let moving = false;
        for (const [kind, tween] of this.shown) {
            if (tween.waiting || !approach(tween, elapsed / (tween.target ? ENTRANCE_MS : EXIT_MS))) continue;
            moving = true;
            if (tween.value === 1) this.onPhase(kind, "here");
            if (tween.value === 0) this.onPhase(kind, "gone");
        }
        for (const tween of this.pointedOut.values()) {
            if (approach(tween, elapsed / POINT_OUT_MS)) moving = true;
        }
        if (moving) this.redraw();
        this.frame = moving ? requestAnimationFrame(this.step) : 0;
    };

    private redraw(): void {
        for (const layer of this.map?.getAllLayers() ?? []) {
            if (Object.keys(INTERACTIVE_LAYER_PROPS).every((key) => layer.get(key))) layer.changed();
        }
    }
}

function prefersReducedMotion(): boolean {
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}
