import { useState, useEffect } from "react";
import { useOL } from "rlayers";
import type { MapBrowserEvent } from "ol";

/** The block under the mouse, or the last one touched. Starts at the middle of the map. */
export function CoordinatesControl() {
    const { map } = useOL();
    const [coordinates, setCoordinates] = useState({ x: 0, z: 0 });

    useEffect(() => {
        const show = ([x, z]: number[]) => {
            const next = { x: Math.floor(x), z: Math.floor(z) };
            setCoordinates((current) => (current.x === next.x && current.z === next.z ? current : next));
        };

        const center = map.getView().getCenter();
        if (center) show(center);

        // Desktop: mouse hover. Mobile: touch drag
        const handleMove = (e: MapBrowserEvent) => show(e.coordinate);
        // Mobile: the touched spot, before any drag
        const handleDown = (e: PointerEvent) => show(map.getEventCoordinate(e));

        const viewport = map.getViewport();

        if (!viewport) return;
        map.on("pointermove", handleMove);
        viewport.addEventListener("pointerdown", handleDown);

        return () => {
            map.un("pointermove", handleMove);
            viewport.removeEventListener("pointerdown", handleDown);
        };
    }, [map]);

    return (
        <div
            data-slot="map-coordinates"
            title="X, Z"
            className="flex min-w-[110px] justify-center px-2 font-minecraft-seven text-sm tracking-wide whitespace-nowrap tabular-nums"
        >
            {coordinates.x}, {coordinates.z}
        </div>
    );
}
