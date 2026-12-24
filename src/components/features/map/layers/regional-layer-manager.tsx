import { useMemo } from "react";
import { RLayerVector } from "rlayers";

import { clusterRadius, fewestInGroup } from "@/components/features/map/lib/cluster-radius.ts";
import type { RegionNames } from "@/components/features/map/lib/region-names.ts";
import type { RegionShape } from "@/components/features/map/lib/regions.ts";
import { ProjectLayer } from "@/components/features/map/layers/project-layer";
import { PinLayer } from "@/components/features/map/layers/pin-layer";
import { ClusterLayer } from "@/components/features/map/core/cluster-layer.tsx";
import { MAP_LAYER_Z } from "@/components/features/map/core/layer-order.ts";
import { INTERACTIVE_LAYER_PROPS } from "@/components/features/map/core/map-interaction-context.tsx";
import type { Toggle } from "@/components/features/map/types";

import type { PinOut, ProjectOut } from "@/api/nexuscore/model";

interface RegionalLayerManagerProps {
    /** Whether pins that are close together become a group. */
    grouped: boolean;
    projects: ProjectOut[];
    pins: PinOut[];
    toggles: {
        projects: Toggle;
        landmarks: Toggle;
        farms: Toggle;
        shops: Toggle;
    };
    currentLayerId: string;
    /** Groups stay inside these regions, or `null` to ignore regions. */
    regions: RegionShape[] | null;
    /** Kept up to date with which region names have pins gathered in them, and which have no room. */
    regionNames: RegionNames;
}

/** Every project and pin. They share one set of groups. */
export function RegionalLayerManager({ grouped, projects, pins, toggles, currentLayerId, regions, regionNames }: RegionalLayerManagerProps) {
    // A project linked to a pin has no marker of its own: the pin stands for it, and opens its card
    const projectSlugs = useMemo(
        () => new Map(projects.flatMap(({ pin_id, wiki_slug }) => (pin_id === null ? [] : [[pin_id, wiki_slug] as const]))),
        [projects],
    );
    const relics = useMemo(() => pins.filter((p) => p.pin_type === "relic"), [pins]);
    const farms = useMemo(() => pins.filter((p) => p.pin_type === "farm"), [pins]);
    const shops = useMemo(() => pins.filter((p) => p.pin_type === "shop"), [pins]);

    const markers = (
        <>
            <ProjectLayer all_projects={projects} toggle={toggles.projects} currentlayer={currentLayerId} />
            <PinLayer pins={relics} toggle={toggles.landmarks} projectSlugs={projectSlugs} currentlayer={currentLayerId} />
            <PinLayer pins={farms} toggle={toggles.farms} projectSlugs={projectSlugs} currentlayer={currentLayerId} />
            <PinLayer pins={shops} toggle={toggles.shops} projectSlugs={projectSlugs} currentlayer={currentLayerId} />
        </>
    );

    if (!grouped) {
        return (
            <RLayerVector zIndex={MAP_LAYER_Z.markers} properties={INTERACTIVE_LAYER_PROPS}>
                {markers}
            </RLayerVector>
        );
    }
    return (
        <ClusterLayer distanceForZoom={clusterRadius} fewestForZoom={fewestInGroup} regions={regions} regionNames={regionNames}>
            {markers}
        </ClusterLayer>
    );
}
