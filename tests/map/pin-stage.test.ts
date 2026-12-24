import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Icon, Style } from "ol/style";
import ImageState from "ol/ImageState";

import { PinStage } from "@/components/features/map/core/pin-stage";
import { latestPattern, nextPattern } from "@/components/features/map/lib/switch-pattern";
import * as patterns from "@/components/features/map/lib/switch-pattern";

const fakeMap = {
    getView: () => ({ getCenter: () => [0, 0], getResolution: () => 1 }),
    getSize: () => [800, 600],
    getAllLayers: () => [],
};

function loadedPin() {
    const icon = new Icon({ src: "pin.png" });
    vi.spyOn(icon, "getImageState").mockReturnValue(ImageState.LOADED);
    vi.spyOn(icon, "getSize").mockReturnValue([20, 30]);
    return new Style({ image: icon });
}

describe("pins on a new layer", () => {
    let frames: FrameRequestCallback[];
    beforeEach(() => {
        frames = [];
        vi.useFakeTimers();
        vi.stubGlobal("window", { matchMedia: () => ({ matches: false }) });
        vi.stubGlobal("requestAnimationFrame", (frame: FrameRequestCallback) => frames.push(frame));
        vi.stubGlobal("cancelAnimationFrame", () => undefined);
    });
    afterEach(() => {
        vi.useRealTimers();
        vi.unstubAllGlobals();
        vi.restoreAllMocks();
    });

    function switchLayer(onPhase = vi.fn()) {
        const stage = new PinStage(["projects"], onPhase);
        stage.attach(fakeMap as never);
        nextPattern();
        const turns = vi.spyOn(patterns, "createTurns");
        stage.show("projects", false);
        stage.restart();
        stage.show("projects", true);
        return { stage, turns, onPhase };
    }

    it("come in the order of the layer, not from the middle", () => {
        const { turns } = switchLayer();
        expect(turns.mock.calls.map(([pattern]) => pattern)).toEqual([latestPattern()]);
    });

    it("come when it's the turn of their spot on the screen", () => {
        const asked = vi.fn(() => 0);
        vi.spyOn(patterns, "createTurns").mockReturnValue(asked);
        const stage = new PinStage(["projects"], vi.fn());
        stage.attach(fakeMap as never);
        // 100 blocks east and 50 south of the middle: right and down
        stage.dress(loadedPin(), { id: "a", kinds: ["projects"], at: [100, 50] });
        expect(asked).toHaveBeenCalledWith(500, 350);
    });

    it("wait until the layer appears, but never stay away", () => {
        const { stage } = switchLayer();
        const pin = { id: "a", kinds: ["projects"], at: [0, 0] };
        const style = loadedPin();
        const queued = frames.length;
        for (const frame of frames.splice(0)) frame(performance.now());
        expect(queued).toBe(1);
        stage.dress(style, pin);
        expect(frames).toHaveLength(0);
        vi.advanceTimersByTime(1600);
        stage.dress(style, pin);
        expect(frames).toHaveLength(1);
    });

    it("are gone when their kind stays hidden", () => {
        const onPhase = vi.fn();
        const stage = new PinStage([], onPhase);
        stage.attach(fakeMap as never);
        stage.show("shops", true);
        stage.show("shops", false);
        onPhase.mockClear();
        stage.restart();
        expect(onPhase).not.toHaveBeenCalledWith("shops", "arriving");
    });
});
