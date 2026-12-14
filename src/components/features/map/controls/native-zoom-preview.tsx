import { useEffect, useState } from "react";
import { useOL } from "rlayers";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { MAP_ZOOM } from "@/lib/map-projections.ts";

/** Tile levels to compare: Geode renders up to 8 today (`--zoomin=2`), 6 is `--zoomin=0`. */
const NATIVE_ZOOM_OPTIONS = [6, 7, 8] as const;

interface NativeZoomPreviewProps {
    value: number;
    onChange: (value: number) => void;
}

/**
 * Temporary control for comparing the map with fewer Geode tile levels.
 * Only shown when the page is opened with `?nativeZoom=6|7|8`. Switching keeps the current view,
 * so the same spot can be compared at each setting.
 */
function NativeZoomPreview({ value, onChange }: NativeZoomPreviewProps) {
    const { map } = useOL();
    const [zoom, setZoom] = useState(() => map.getView().getZoom() ?? MAP_ZOOM.default);

    useEffect(() => {
        const view = map.getView();
        const update = () => setZoom(view.getZoom() ?? MAP_ZOOM.default);

        update();
        view.on("change:resolution", update);
        return () => view.un("change:resolution", update);
    }, [map]);

    const roundedZoom = Math.round(zoom);
    const tileZoom = Math.min(roundedZoom, value);
    const pixelsPerBlock = 2 ** (roundedZoom - MAP_ZOOM.default);

    return (
        <div data-slot="native-zoom-preview" className={"absolute bottom-0 left-0 z-10 m-2.5"}>
            <Card className={"bg-background/60 backdrop-blur-sm p-0 gap-0 overflow-hidden rounded-2xl"}>
                <CardContent className={"border border-white/20 rounded-xl flex flex-col gap-1 p-2 text-xs"}>
                    <span data-slot="native-zoom-preview-label" className={"text-muted-foreground"}>
                        Highest tile zoom
                    </span>

                    <div data-slot="native-zoom-preview-options" className={"flex gap-1"}>
                        {NATIVE_ZOOM_OPTIONS.map((option) => (
                            <Button
                                key={option}
                                size={"xs"}
                                variant={option === value ? "default" : "ghost"}
                                onClick={() => onChange(option)}
                            >
                                {option}
                            </Button>
                        ))}
                    </div>

                    <span data-slot="native-zoom-preview-status" className={"text-muted-foreground tabular-nums"}>
                        Map zoom {roundedZoom} ({pixelsPerBlock >= 1 ? `${pixelsPerBlock} px` : `1/${1 / pixelsPerBlock} px`}{" "}
                        per block)
                        <br />
                        {roundedZoom > value
                            ? `Upscaling zoom ${value} tiles ${2 ** (roundedZoom - value)}×`
                            : `Loading zoom ${tileZoom} tiles`}
                    </span>
                </CardContent>
            </Card>
        </div>
    );
}

/** Reads `?nativeZoom=` from the URL. Returns undefined when absent or not one of the options. */
function parseNativeZoomParam(value: unknown): number | undefined {
    const parsed = Number(value);
    return (NATIVE_ZOOM_OPTIONS as readonly number[]).includes(parsed) ? parsed : undefined;
}

export { NativeZoomPreview, parseNativeZoomParam };
