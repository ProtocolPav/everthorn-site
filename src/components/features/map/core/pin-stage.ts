import ImageState from "ol/ImageState";
import type OlMap from "ol/Map";
import { Icon, type Style } from "ol/style";

import { INTERACTIVE_LAYER_PROPS } from "@/components/features/map/core/map-interaction-context.tsx";
import { pinLook } from "@/components/features/map/lib/pin-look.ts";

const SHOW_MS = 300;
const HIDE_MS = 170;
const POINT_OUT_MS = 140;
/** Steps an animation is drawn in, so each style is only made once. */
const STEPS = 24;
const ON_TOP_Z = 5000;

interface Tween {
    value: number;
    target: number;
}

function approach(tween: Tween, change: number): boolean {
    if (tween.value === tween.target) return false;
    const distance = tween.target - tween.value;
    tween.value = Math.abs(distance) <= change ? tween.target : tween.value + Math.sign(distance) * change;
    return true;
}

/**
 * Animates the pins on the map by kind: they drop in, shrink away, and stand out while their kind is
 * pointed at in the control bar. Pins are drawn on a canvas, so it changes their style each frame.
 */
export class PinStage {
    private map: OlMap | null = null;
    private frame = 0;
    private lastFrame = 0;
    private readonly shown = new Map<string, Tween>();
    private readonly pointedOut = new Map<string, Tween>();
    private readonly styles = new WeakMap<Style, Map<string, Style>>();
    private readonly onHidden: (kind: string) => void;

    constructor(shownKinds: string[], onHidden: (kind: string) => void) {
        for (const kind of shownKinds) this.shown.set(kind, { value: 1, target: 1 });
        this.onHidden = onHidden;
    }

    attach(map: OlMap): () => void {
        this.map = map;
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
        this.play();
    }

    pointOut(kind: string | null): void {
        if (kind && !this.pointedOut.has(kind)) this.pointedOut.set(kind, { value: 0, target: 0 });
        for (const [key, tween] of this.pointedOut) tween.target = Number(key === kind);
        this.play();
    }

    /** A pin's (or a group's) style as it should look right now. */
    dress(style: Style, kinds: string[]): Style | undefined {
        const most = (tweens: Map<string, Tween>, keys: Iterable<string>) =>
            Math.max(0, ...[...keys].map((kind) => Math.round((tweens.get(kind)?.value ?? 0) * STEPS) / STEPS));
        const shown = most(this.shown, kinds);
        const pointedOut = most(this.pointedOut, kinds);
        // Players never step back for other pins
        const anyPointedOut = kinds.includes("players") ? pointedOut : most(this.pointedOut, this.pointedOut.keys());
        if (shown === 0) return undefined;
        if (shown === 1 && anyPointedOut === 0) return style;

        const image = style.getImage();
        if (!(image instanceof Icon)) return style;
        // Its size is only known once it has loaded
        if (image.getImageState() !== ImageState.LOADED) {
            image.load();
            return shown === 1 ? style : undefined;
        }

        const key = `${shown}:${pointedOut}:${anyPointedOut}`;
        const cached = this.styles.get(style) ?? new Map<string, Style>();
        this.styles.set(style, cached);
        let dressed = cached.get(key);
        if (!dressed) {
            const look = pinLook({ shown, pointedOut, anyPointedOut, reducedMotion: prefersReducedMotion() });
            const icon = image.clone();
            const [scaleX, scaleY] = image.getScaleArray();
            icon.setScale([scaleX * look.scale, scaleY * look.scale]);
            icon.setDisplacement([0, look.lift]);
            icon.setOpacity(image.getOpacity() * look.opacity);
            dressed = style.clone();
            dressed.setImage(icon);
            if (look.onTop) dressed.setZIndex((style.getZIndex() ?? 0) + ON_TOP_Z);
            cached.set(key, dressed);
        }
        return dressed;
    }

    private play(): void {
        if (this.frame || !this.map) return;
        this.lastFrame = performance.now();
        this.frame = requestAnimationFrame(this.step);
    }

    private readonly step = (now: number) => {
        const elapsed = Math.max(0, now - this.lastFrame);
        this.lastFrame = now;
        let moving = false;
        for (const [kind, tween] of this.shown) {
            if (!approach(tween, elapsed / (tween.target ? SHOW_MS : HIDE_MS))) continue;
            moving = true;
            if (tween.value === 0) this.onHidden(kind);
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
