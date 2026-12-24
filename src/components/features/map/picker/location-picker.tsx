import { lazy, useState } from "react";

import { MapButton, MapDialog } from "@/components/features/map/picker/map-dialog.tsx";
import { useMapReferences, type MapReference } from "@/components/features/map/picker/map-references.tsx";
import type { MapSpot, PlacedSpot } from "@/components/features/map/picker/spot-map.tsx";
import { dimensionLayer } from "@/lib/dimensions.ts";

// OpenLayers touches `window` on import, so the map only loads in the browser once the dialog opens
const SpotMap = lazy(() => import("@/components/features/map/picker/spot-map.tsx").then((m) => ({ default: m.SpotMap })));

interface LocationMapPickerProps {
    x?: number;
    y?: number;
    z?: number;
    radius?: number;
    onSelect: (spot: PlacedSpot) => void;
}

/**
 * The form's other spots. The one being edited is left out: it's found by its saved position, and only once, so
 * another one on the same spot still shows.
 */
function otherSpots(references: MapReference[], own: MapSpot): MapSpot[] {
    const index = references.findIndex(
        ({ x, z, radius, dimension }) => x === own.at?.x && z === own.at.z && radius === (own.radius ?? 0) && dimension === own.dimension,
    );
    return references
        .filter((_, i) => i !== index)
        .map(({ x, z, radius, dimension, label }, i) => ({ id: `other-${i}`, at: { x, z }, radius, dimension, label }));
}

function PickerMap({ saved, onUse }: { saved: MapSpot; onUse: (spot: PlacedSpot) => void }) {
    const references = useMapReferences();
    const [others] = useState(() => otherSpots(references, saved));
    const [placed, setPlaced] = useState<PlacedSpot | null>(null);
    const active: MapSpot = placed
        ? { ...saved, at: { x: placed.x, z: placed.z }, y: placed.y, radius: placed.radius, dimension: placed.dimension }
        : saved;
    return (
        <SpotMap
            spots={others}
            active={active}
            clickPlaces
            onPlace={setPlaced}
            title="Place the area"
            doneLabel="Use this area"
            canFinish={!!placed}
            onDone={() => placed && onUse(placed)}
            layer={dimensionLayer(saved.dimension)}
        />
    );
}

/** A button for a CoordinateInput's addon slot. Opens the map to pick a block and the area around it. */
export function LocationMapPicker({ x, y, z, radius, onSelect }: LocationMapPickerProps) {
    const [open, setOpen] = useState(false);
    // A blank one starts at 0, 0, 0, under the bedrock of spawn
    const hasSpot = Number.isFinite(x) && Number.isFinite(z) && !(x === 0 && y === 0 && z === 0);
    const saved: MapSpot = {
        id: "own",
        label: "",
        at: hasSpot ? { x: x!, z: z! } : null,
        y: Number.isFinite(y) ? y : undefined,
        radius: radius ?? 0,
        // Areas don't say which dimension they are in
        dimension: "minecraft:overworld",
    };
    return (
        <MapDialog trigger={<MapButton />} open={open} onOpenChange={setOpen}>
            <PickerMap
                saved={saved}
                onUse={(spot) => {
                    onSelect(spot);
                    setOpen(false);
                }}
            />
        </MapDialog>
    );
}
