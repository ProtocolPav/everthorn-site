import React from "react";
import { useOL } from "rlayers";

import { PinStage } from "@/components/features/map/core/pin-stage.ts";
import type { Toggle } from "@/components/features/map/types";

/** Feature property: the kind of pin it is (a pin toggle's id). */
const PIN_KIND = "pinKind";

interface PinStageValue {
    stage: PinStage;
    /** The pin toggles for the map's layers. A kind that was just hidden stays on until its pins are gone. */
    drawn: Toggle[];
    /** The shown kind being pointed at in the control bar. */
    pointedOut: string | null;
    /** Kinds whose pins are on their way out. */
    leaving: string[];
}

const PinStageContext = React.createContext<PinStageValue | null>(null);

/** Runs the pins' animations for the pin toggles. `pointedAt` is the kind the control bar is pointing at. */
function usePinStage(pins: Toggle[], pointedAt: string | null): PinStageValue {
    // Kinds with pins on the map. It lags behind when a kind is hidden, until its pins have left
    const [present, setPresent] = React.useState(() => pins.filter((pin) => pin.visible).map((pin) => pin.id));
    const [stage] = React.useState(
        () => new PinStage(present, (kind) => setPresent((kinds) => kinds.filter((id) => id !== kind))),
    );
    const pointedOut = pins.some((pin) => pin.id === pointedAt && pin.visible) ? pointedAt : null;

    React.useEffect(() => {
        setPresent((kinds) => [...new Set([...kinds, ...pins.filter((pin) => pin.visible).map((pin) => pin.id)])]);
        for (const pin of pins) stage.show(pin.id, pin.visible);
    }, [stage, pins]);
    React.useEffect(() => stage.pointOut(pointedOut), [stage, pointedOut]);

    return React.useMemo(
        () => ({
            stage,
            drawn: pins.map((pin) => ({ ...pin, visible: pin.visible || present.includes(pin.id) })),
            pointedOut,
            leaving: pins.filter((pin) => !pin.visible && present.includes(pin.id)).map((pin) => pin.id),
        }),
        [stage, pins, present, pointedOut],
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

/** What a pin's name does while its kind, or another one, is pointed at or hidden. */
function useLabelState(kind: string): "dimmed" | "leaving" | undefined {
    const { pointedOut, leaving } = useStage();
    if (leaving.includes(kind)) return "leaving";
    // Players' names never step back
    return pointedOut && pointedOut !== kind && kind !== "players" ? "dimmed" : undefined;
}

export { PIN_KIND, PinStageProvider, useLabelState, usePinStage, useStage };
