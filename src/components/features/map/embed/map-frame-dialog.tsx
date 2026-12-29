import { Suspense, lazy, useCallback, useRef, useState } from "react";
import { ClientOnly } from "@tanstack/react-router";

import { CoordinateInput } from "@/components/common/coordinate-input.tsx";
import { DEFAULT_LAYERS, DEFAULT_PINS } from "@/components/features/map/config/map-defaults.ts";
import { voidColour } from "@/components/features/map/controls/map-picture.tsx";
import type { FrameShape, MapFrameView } from "@/components/features/map/lib/frame-view.ts";
import type { Toggle } from "@/components/features/map/types";
import { Button } from "@/components/ui/button.tsx";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog.tsx";
import { Input } from "@/components/ui/input.tsx";
import { useNearScreen } from "@/hooks/use-near-screen.ts";
import type { Coordinates } from "@/lib/coordinates.ts";
import { cn } from "@/lib/utils.ts";

export type { MapFrameView };

// The map needs the browser, and is a lot to load for a page that may not have one
const MapFrame = lazy(() => import("@/components/features/map/embed/map-frame.tsx").then((module) => ({ default: module.MapFrame })));
const MovableMapFrame = lazy(() => import("@/components/features/map/embed/map-frame.tsx").then((module) => ({ default: module.MovableMapFrame })));

const SHAPES: { id: FrameShape; name: string; className: string }[] = [
    { id: "wide", name: "Wide", className: "aspect-3/1" },
    { id: "normal", name: "Normal", className: "aspect-2/1" },
    { id: "tall", name: "Tall", className: "aspect-4/3" },
];

/** A village in the middle of the world, with its projects and landmarks. */
export const FIRST_VIEW: MapFrameView = { x: 0, z: 0, layer: "overworld", zoom: 0, pins: ["projects", "relics"], shape: "normal" };

function shapeClass(shape: FrameShape): string {
    return (SHAPES.find(({ id }) => id === shape) ?? SHAPES[1]).className;
}

/** "Map around 120, -40 in the Nether", for people who can't see it. */
function describeView({ x, z, layer, marker }: MapFrameView): string {
    return `Map around ${marker ? `${marker}, at ` : ""}${x}, ${z}, ${DEFAULT_LAYERS.find(({ id }) => id === layer)?.name ?? "Overworld"}`;
}

/** The map as someone set it up for a page, in its own shape. It loads once it's almost on the screen. */
export function MapFrameInPage({ view, className }: { view: MapFrameView; className?: string }) {
    const [frame, isNear] = useNearScreen<HTMLDivElement>();
    return (
        <div
            ref={frame}
            data-slot="map-frame"
            role="group"
            aria-label={describeView(view)}
            className={cn("overflow-hidden rounded-xl", shapeClass(view.shape), voidColour(view.layer), className)}
        >
            {isNear && (
                <ClientOnly>
                    <Suspense>
                        <MapFrame view={view} />
                    </Suspense>
                </ClientOnly>
            )}
        </div>
    );
}

function Choice({ option, isOn, onToggle }: { option: Pick<Toggle, "name" | "image">; isOn: boolean; onToggle: () => void }) {
    return (
        <button
            type="button"
            aria-pressed={isOn}
            onClick={onToggle}
            className={cn(
                "flex h-9 items-center gap-2 rounded-md border px-3 text-sm outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring pointer-coarse:h-11",
                isOn ? "border-foreground/40 bg-accent" : "text-muted-foreground hover:bg-accent/50",
            )}
        >
            {option.image && <img src={option.image} alt="" className={cn("size-4.5 object-contain [image-rendering:pixelated]", !isOn && "opacity-50 grayscale")} />}
            {option.name}
        </button>
    );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
    return (
        <div role="group" aria-label={label} className="grid gap-1.5 sm:grid-cols-[6rem_1fr] sm:items-center">
            <span className="text-sm text-muted-foreground">{label}</span>
            <div className="flex flex-wrap items-center gap-1.5">{children}</div>
        </div>
    );
}

interface MapFrameDialogProps {
    /** What it shows now, or where to begin. */
    view: MapFrameView;
    open: boolean;
    onOpenChange: (open: boolean) => void;
    onSave: (view: MapFrameView) => void;
}

function Chooser({ view: saved, onSave }: Pick<MapFrameDialogProps, "view" | "onSave">) {
    const [view, setView] = useState(saved);
    // Halfway through typing a number there's no position
    const [typed, setTyped] = useState<Partial<Coordinates>>([saved.x, 0, saved.z]);
    const change = (part: Partial<MapFrameView>) => setView((current) => ({ ...current, ...part }));

    const latest = useRef(view);
    latest.current = view;
    const handleMove = useCallback((to: Pick<MapFrameView, "x" | "z" | "zoom">) => {
        const { x, z, zoom } = latest.current;
        if (x === to.x && z === to.z && zoom === to.zoom) return;
        setView((current) => ({ ...current, ...to }));
        // Not when the map only followed what is being typed
        if (x !== to.x || z !== to.z) setTyped([to.x, 0, to.z]);
    }, []);

    return (
        <>
            <div className={cn("mx-auto w-full max-w-[680px] shrink-0 overflow-hidden rounded-xl", shapeClass(view.shape), voidColour(view.layer))}>
                <Suspense>
                    <MovableMapFrame view={view} onMove={handleMove} />
                </Suspense>
            </div>
            <div className="grid gap-4 sm:gap-3">
                <Row label="Middle">
                    <CoordinateInput
                        flat
                        value={typed}
                        onChange={(next) => {
                            setTyped(next);
                            if (Number.isFinite(next[0]) && Number.isFinite(next[2])) change({ x: Math.round(next[0]), z: Math.round(next[2]) });
                        }}
                    />
                    <Input
                        aria-label="Name for the middle"
                        placeholder="Name it"
                        maxLength={40}
                        value={view.marker ?? ""}
                        onChange={(event) => change({ marker: event.target.value || undefined })}
                        className="h-9 w-48 max-sm:flex-1"
                    />
                </Row>
                <Row label="World">
                    {DEFAULT_LAYERS.map((layer) => (
                        <Choice key={layer.id} option={layer} isOn={view.layer === layer.id} onToggle={() => change({ layer: layer.id })} />
                    ))}
                </Row>
                <Row label="Show">
                    {DEFAULT_PINS.map((pin) => {
                        const isOn = view.pins.includes(pin.id);
                        return (
                            <Choice
                                key={pin.id}
                                option={pin}
                                isOn={isOn}
                                onToggle={() => change({ pins: isOn ? view.pins.filter((id) => id !== pin.id) : [...view.pins, pin.id] })}
                            />
                        );
                    })}
                </Row>
                <Row label="Shape">
                    {SHAPES.map((shape) => (
                        <Choice key={shape.id} option={shape} isOn={view.shape === shape.id} onToggle={() => change({ shape: shape.id })} />
                    ))}
                </Row>
            </div>
            <div className="flex justify-end gap-2">
                <DialogClose asChild>
                    <Button variant="outline">Cancel</Button>
                </DialogClose>
                <Button onClick={() => onSave({ ...view, marker: view.marker?.trim() || undefined })}>Use this map</Button>
            </div>
        </>
    );
}

/** To choose what a map in a page shows, by moving the map itself. */
export function MapFrameDialog({ view, open, onOpenChange, onSave }: MapFrameDialogProps) {
    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent
                className="max-h-[calc(100dvh-2rem)] overflow-y-auto max-sm:p-4 sm:max-w-[730px]"
                // Not into the first number, which would open the keyboard on a phone
                onOpenAutoFocus={(event) => {
                    event.preventDefault();
                    (event.currentTarget as HTMLElement).focus();
                }}
            >
                <div>
                    <DialogTitle className="font-almendra text-2xl leading-none font-normal [word-spacing:0.1em]">What the map shows</DialogTitle>
                    <DialogDescription className="mt-2">Drag the map and zoom in or out. Readers see exactly this and can't move it.</DialogDescription>
                </div>
                <Chooser view={view} onSave={onSave} />
            </DialogContent>
        </Dialog>
    );
}
