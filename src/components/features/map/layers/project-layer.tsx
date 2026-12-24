import React from "react";

import projectPin from "/map/pins/project.png";
import abandonedPin from "/map/pins/abandoned.png";
import completedPin from "/map/pins/completed.png";
import type { Toggle } from "@/components/features/map/types";
import { WikiArticleCardBySlug } from "@/components/features/wiki/article-card.tsx";
import type { ProjectOut } from "@/api/nexuscore/model";
import { createMarkerIconStyle } from "@/components/features/map/lib/styles.tsx";
import { LABEL_PRIORITY } from "@/components/features/map/core/layer-order.ts";
import { MapMarker } from "@/components/features/map/core/map-marker.tsx";

// Pin images are 25.6×41.6, shown at 0.8× and anchored at their bottom-left corner
const ICON = { size: [20.46, 33.28] as [number, number], anchor: [0, 1] as [number, number] };

const project_style = createMarkerIconStyle(projectPin, ICON);
const abandoned_style = createMarkerIconStyle(abandonedPin, ICON);
const completed_style = createMarkerIconStyle(completedPin, ICON);

/** The pin of a project with this status. */
export function projectStyle(status: ProjectOut["status"]) {
    switch (status) {
        case "abandoned":
            return abandoned_style;
        case "completed":
            return completed_style;
        default:
            return project_style;
    }
}

const ProjectMarker = React.memo(function ProjectMarker({ project }: { project: ProjectOut }) {
    return (
        <MapMarker
            id={`project:${project.project_id}`}
            kind="projects"
            x={project.coordinates[0]}
            z={project.coordinates[2]}
            style={projectStyle(project.status)}
            label={project.name}
            labelPriority={LABEL_PRIORITY.projects}
            popup={<div className="w-72"><WikiArticleCardBySlug slug={project.wiki_slug} /></div>}
        />
    );
});

/** Project markers. Render inside a vector or cluster layer. */
export const ProjectLayer = React.memo(
    ({ all_projects, toggle, currentlayer }: { all_projects: ProjectOut[]; toggle: Toggle; currentlayer: string }) => {
        if (!toggle.visible) return null;

        const filtered_projects = all_projects.filter(
            (project) => project.dimension === `minecraft:${currentlayer}` && !project.pin_id,
        );

        return (
            <>
                {filtered_projects.map((project) => (
                    <ProjectMarker key={project.project_id} project={project} />
                ))}
            </>
        );
    },
);

ProjectLayer.displayName = "ProjectLayer";
