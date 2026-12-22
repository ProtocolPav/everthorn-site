import React, { useMemo } from "react";

import { REGIONS, groupItemsByRegion, REGION_COLLAPSE_ZOOM } from "@/components/features/map/lib/regions";
import type { Region } from "@/components/features/map/lib/regions";
import { createMinecraftBlockStyle, createRegionBadgeStyle, createRegionPolygonStyle } from "@/components/features/map/lib/styles";
import { clusterRadius } from "@/components/features/map/lib/cluster-radius.ts";
import { fromLegacyZoom } from "@/components/features/map/lib/projections.ts";
import { ProjectLayer } from "@/components/features/map/layers/project-layer";
import { PinLayer } from "@/components/features/map/layers/pin-layer";
import { ClusterLayer } from "@/components/features/map/core/cluster-layer.tsx";
import type { Toggle } from "@/components/features/map/types";

import type { PinOut, ProjectOut } from "@/api/nexuscore/model";

/** OL zoom at and below which a region collapses into a single badge. */
const COLLAPSE_ZOOM = fromLegacyZoom(REGION_COLLAPSE_ZOOM);
const COLLAPSED_RADIUS = 100000;

interface RegionalLayerManagerProps {
    projects: ProjectOut[];
    pins: PinOut[];
    toggles: {
        projects: Toggle;
        landmarks: Toggle;
        farms: Toggle;
        shops: Toggle;
    };
    currentLayerId: string;
}

const RegionContent = React.memo(
    ({
        projects,
        pins,
        projectSlugs,
        toggles,
        currentLayerId,
    }: {
        projects: ProjectOut[];
        pins: PinOut[];
        projectSlugs: Map<number, string>;
        toggles: RegionalLayerManagerProps["toggles"];
        currentLayerId: string;
    }) => {
        const relics = useMemo(() => pins.filter((p) => p.pin_type === "relic"), [pins]);
        const farms = useMemo(() => pins.filter((p) => p.pin_type === "farm"), [pins]);
        const shops = useMemo(() => pins.filter((p) => p.pin_type === "shop"), [pins]);

        return (
            <>
                <ProjectLayer all_projects={projects} toggle={toggles.projects} currentlayer={currentLayerId} />
                <PinLayer pins={relics} toggle={toggles.landmarks} projectSlugs={projectSlugs} currentlayer={currentLayerId} />
                <PinLayer pins={farms} toggle={toggles.farms} projectSlugs={projectSlugs} currentlayer={currentLayerId} />
                <PinLayer pins={shops} toggle={toggles.shops} projectSlugs={projectSlugs} currentlayer={currentLayerId} />
            </>
        );
    },
);

RegionContent.displayName = "RegionContent";

function regionDistance(zoom: number) {
    return zoom <= COLLAPSE_ZOOM ? COLLAPSED_RADIUS : clusterRadius(zoom);
}

function blockStyle(count: number) {
    return createMinecraftBlockStyle(count);
}

/** One cluster group per region: collapses into a named badge when zoomed out. */
function RegionCluster({ region, children }: { region: Region; children: React.ReactNode }) {
    const clusterStyle = React.useCallback(
        (count: number, zoom: number) =>
            zoom <= COLLAPSE_ZOOM ? createRegionBadgeStyle(region, count) : createMinecraftBlockStyle(count),
        [region],
    );

    const hoverOutline = React.useMemo(
        () => ({ polygon: region.polygon, style: createRegionPolygonStyle(region.color, 0.8) }),
        [region],
    );

    return (
        <ClusterLayer distanceForZoom={regionDistance} clusterStyle={clusterStyle} hoverOutline={hoverOutline}>
            {children}
        </ClusterLayer>
    );
}

export function RegionalLayerManager({ projects, pins, toggles, currentLayerId }: RegionalLayerManagerProps) {
    const { groups, unassigned } = useMemo(() => groupItemsByRegion(projects, pins), [projects, pins]);
    // A project linked to a pin has no marker of its own: the pin stands for it, and opens its card.
    // From all projects, since the two can be in different regions
    const projectSlugs = useMemo(
        () => new Map(projects.flatMap(({ pin_id, wiki_slug }) => (pin_id === null ? [] : [[pin_id, wiki_slug] as const]))),
        [projects],
    );

    return (
        <>
            {REGIONS.map((region) => {
                const group = groups[region.id];
                if (group.projects.length === 0 && group.pins.length === 0) return null;

                return (
                    <RegionCluster key={region.id} region={region}>
                        <RegionContent
                            projects={group.projects}
                            pins={group.pins}
                            projectSlugs={projectSlugs}
                            toggles={toggles}
                            currentLayerId={currentLayerId}
                        />
                    </RegionCluster>
                );
            })}

            {(unassigned.projects.length > 0 || unassigned.pins.length > 0) && (
                <ClusterLayer distanceForZoom={clusterRadius} clusterStyle={blockStyle} hoverOutline="coverage">
                    <RegionContent
                        projects={unassigned.projects}
                        pins={unassigned.pins}
                        projectSlugs={projectSlugs}
                        toggles={toggles}
                        currentLayerId={currentLayerId}
                    />
                </ClusterLayer>
            )}
        </>
    );
}
