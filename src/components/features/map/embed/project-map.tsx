import React from "react";
import { useOL } from "rlayers";

import type { ProjectOut } from "@/api/nexuscore/model";
import { useBaseMap, type MapExtension } from "@/components/features/map/core/base-map-context.ts";
import { EditOnMapButton, EmbeddedMap } from "@/components/features/map/embed/embedded-map.tsx";
import { NamedSpot } from "@/components/features/map/embed/named-spot.tsx";
import { projectStyle } from "@/components/features/map/layers/project-layer.tsx";
import { dimensionLayer, layerDimension } from "@/lib/dimensions.ts";
import { mapLink } from "@/lib/map-link.ts";

/** The block a pixel wide, so there's about a village of land around it. */
const START_ZOOM = 0;
/** Someone may still be typing. */
const SETTLE_MS = 400;
const MOVE_MS = 500;

interface ProjectMapProps {
    project: Pick<ProjectOut, "project_id" | "pin_id" | "name" | "status" | "coordinates" | "dimension">;
    /** Where it is, or would be after saving. */
    coordinates: number[];
    dimension: string;
    /** It's opened from the Map Editor, so there's no link to it. */
    inEditor?: boolean;
}

const ProjectMapContext = React.createContext<ProjectMapProps | null>(null);

function useProjectMap(): ProjectMapProps {
    const context = React.useContext(ProjectMapContext);
    if (!context) throw new Error("useProjectMap must be used inside <ProjectMap>");
    return context;
}

/** The project itself, never in a group. */
function Spot() {
    const { project, coordinates, dimension } = useProjectMap();
    const { seenLayerId } = useBaseMap();
    const [x, , z] = coordinates;
    if (layerDimension(seenLayerId) !== dimension) return null;
    return <NamedSpot x={x} z={z} name={project.name} pin={projectStyle(project.status)} />;
}

/** Goes along when the coordinates or the dimension change. */
function Camera() {
    const { map } = useOL();
    const { coordinates, dimension } = useProjectMap();
    const { showLayer } = useBaseMap();
    const [x, , z] = coordinates;
    const layer = dimensionLayer(dimension);

    const shown = React.useRef(layer);
    React.useEffect(() => {
        if (shown.current === layer) return;
        shown.current = layer;
        showLayer(layer);
    }, [layer, showLayer]);

    React.useEffect(() => {
        const timer = setTimeout(() => {
            const view = map.getView();
            const [fromX, fromZ] = view.getCenter() ?? [];
            if (fromX === x && fromZ === z) return;
            const isCalm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
            view.animate({ center: [x, z], duration: isCalm ? 0 : MOVE_MS });
        }, SETTLE_MS);
        return () => clearTimeout(timer);
    }, [map, x, z]);
    return null;
}

/** The editor has it where it's saved, not where it would be. */
function EditButton() {
    const { coordinates, dimension } = useProjectMap().project;
    return <EditOnMapButton href={mapLink(coordinates, dimension, { editor: "move" })} />;
}

/** A project in the middle of the map, with what's around it. */
export function ProjectMap({ project, coordinates, dimension, inEditor = false }: ProjectMapProps) {
    // Halfway through typing a number there's no position
    const lastKnown = React.useRef(coordinates);
    if (coordinates.every(Number.isFinite)) lastKnown.current = coordinates;
    const at = lastKnown.current;

    const { project_id, pin_id } = project;
    const extensions = React.useMemo<MapExtension[]>(
        () => [
            {
                id: "project",
                // A linked pin stands in for it
                hides: [`project:${project_id}`, `pin:${pin_id}`],
                corner: !inEditor && <EditButton />,
                children: (
                    <>
                        <Spot />
                        <Camera />
                    </>
                ),
            },
        ],
        [project_id, pin_id, inEditor],
    );
    return (
        <ProjectMapContext value={{ project, coordinates: at, dimension }}>
            <EmbeddedMap start={{ x: at[0], z: at[2], layer: dimensionLayer(dimension), zoom: START_ZOOM }} extensions={extensions} />
        </ProjectMapContext>
    );
}
