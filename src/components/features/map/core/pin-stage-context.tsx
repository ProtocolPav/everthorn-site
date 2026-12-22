import React from "react";
import { useOL } from "rlayers";

import { PinStage, type PinPhase } from "@/components/features/map/core/pin-stage.ts";
import type { Toggle } from "@/components/features/map/types";

/** Feature property: the kind of pin it is (a pin toggle's id). */
const PIN_KIND = "pinKind";

interface PinStageValue {
    stage: PinStage;
    /** The pin toggles for the map's layers. A kind that was just hidden stays on until its pins are gone. */
    drawn: Toggle[];
    /** The shown kind being pointed at in the control bar. */
    pointedOut: string | null;
    /** Kinds whose pins are on their way in or out. */
    moving: string[];
}

const PinStageContext = React.createContext<PinStageValue | null>(null);

/** Runs the pins' animations for the pin toggles. `pointedAt` is the kind the control bar is pointing at. */
function usePinStage(pins: Toggle[], pointedAt: string | null, layer: string): PinStageValue {
    // It lags behind when a kind is hidden, until its pins have left
    const [phases, setPhases] = React.useState<Record<string, PinPhase>>(() =>
        Object.fromEntries(pins.map((pin) => [pin.id, pin.visible ? "arriving" : "gone"])),
    );
    const [stage] = React.useState(
        () =>
            new PinStage(
                pins.filter((pin) => pin.visible).map((pin) => pin.id),
                (kind, phase) => setPhases((all) => (all[kind] === phase ? all : { ...all, [kind]: phase })),
            ),
    );
    const pointedOut = pins.some((pin) => pin.id === pointedAt && pin.visible) ? pointedAt : null;

    React.useEffect(() => {
        for (const pin of pins) stage.show(pin.id, pin.visible);
    }, [stage, pins]);
    React.useEffect(() => stage.pointOut(pointedOut), [stage, pointedOut]);

    // Before the browser draws the new layer, so its pins aren't there for a moment and then drop in
    const drawnLayer = React.useRef(layer);
    React.useLayoutEffect(() => {
        if (drawnLayer.current === layer) return;
        drawnLayer.current = layer;
        stage.restart();
    }, [stage, layer]);

    return React.useMemo(
        () => ({
            stage,
            drawn: pins.map((pin) => ({ ...pin, visible: pin.visible || phases[pin.id] !== "gone" })),
            pointedOut,
            moving: pins
                .filter((pin) => phases[pin.id] === "arriving" || (!pin.visible && phases[pin.id] !== "gone"))
                .map((pin) => pin.id),
        }),
        [stage, pins, phases, pointedOut],
    );
}

/** Must be inside `<RMap>`. */
function PinStageProvider({ value, children }: { value: PinStageValue; children: React.ReactNode }) {
    const { map } = useOL();
    React.useEffect(() => value.stage.attach(map), [value.stage, map]);
    return <PinStageContext.Provider value={value}>{children}</PinStageContext.Provider>;
}

function useStage(): PinStageValue {
    const context = React.useContext(PinStageContext);
    if (!context) throw new Error("useStage must be used inside <PinStageProvider>");
    return context;
}

/** What a pin's name does: it comes once its pin has landed, leaves before it, and steps back for other kinds. */
function useLabelState(kind: string): "dimmed" | "away" | undefined {
    const { pointedOut, moving } = useStage();
    if (moving.includes(kind)) return "away";
    // Players' names never step back
    return pointedOut && pointedOut !== kind && kind !== "players" ? "dimmed" : undefined;
}

export { PIN_KIND, PinStageProvider, useLabelState, usePinStage, useStage };
