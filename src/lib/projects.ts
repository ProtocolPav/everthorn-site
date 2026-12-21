import type { ProjectOut, StatusEnum } from "@/api/nexuscore/model";

/** What each status is called on screen. NexusCore's "abandoned" reads as Available. */
export const PROJECT_STATUS_LABEL: Record<StatusEnum, string> = {
    pending: "Pending",
    ongoing: "Ongoing",
    completed: "Completed",
    abandoned: "Available",
};

export function projectStatusLabel(status: string): string {
    return PROJECT_STATUS_LABEL[status as StatusEnum] ?? status;
}

/** "1204, 64, -332", for reading and copying. */
export function formatCoordinates(coordinates: number[]): string {
    return coordinates.map((value) => Math.round(value)).join(", ");
}

/**
 * When a project last meant something to staff: the day it started, or, for
 * applications with no start date, the day its status last changed.
 */
export function projectDate(project: Pick<ProjectOut, "started_on" | "status_since">): Date {
    return new Date(project.started_on ?? project.status_since);
}

/**
 * The date that best describes where a project is: when it was applied for
 * while pending, when it was completed once done, otherwise when it started.
 */
export interface ProjectMilestone {
    kind: "applied" | "started" | "completed";
    date: Date;
}

export function projectMilestone(
    project: Pick<ProjectOut, "status" | "status_since" | "started_on" | "completed_on">,
): ProjectMilestone {
    if (project.status === "pending") return { kind: "applied", date: new Date(project.status_since) };
    if (project.status === "completed" && project.completed_on) return { kind: "completed", date: new Date(project.completed_on) };
    return { kind: "started", date: projectDate(project) };
}

/**
 * A project's Discord thread. Takes the IDs as NexusCore sends them, as strings:
 * a Discord ID is too big for a JavaScript number, which would round it.
 */
export function discordThreadUrl(guildId: string, threadId: string): string {
    return `https://discord.com/channels/${guildId}/${threadId}`;
}

/** Where the world map opens on these coordinates. */
export function projectMapUrl(coordinates: number[]): string {
    return `/map?x=${Math.round(coordinates[0])}&z=${Math.round(coordinates[2])}&zoom=3`;
}

export type ProjectSort = "newest" | "oldest" | "name";

export function sortProjects<T extends Pick<ProjectOut, "name" | "started_on" | "status_since">>(projects: T[], sort: ProjectSort): T[] {
    const sorted = [...projects];
    if (sort === "name") return sorted.sort((a, b) => a.name.localeCompare(b.name));
    const direction = sort === "oldest" ? 1 : -1;
    return sorted.sort((a, b) => direction * (projectDate(a).getTime() - projectDate(b).getTime()));
}

/**
 * A cover for projects without a wiki image: a gradient whose hue comes from
 * the direction of the project from spawn, so nearby builds look related.
 */
export function projectCoverStyle(coordinates: number[]): React.CSSProperties {
    const x = coordinates[0] || 0;
    const z = coordinates[2] || 0;
    const h1 = (Math.atan2(z, x) * (180 / Math.PI) + 360) % 360;
    const h2 = (h1 + 45) % 360;

    return {
        backgroundColor: `hsl(${h1}, 60%, 20%)`,
        backgroundImage: `
      url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.75' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='0.25'/%3E%3C/svg%3E"),
      linear-gradient(135deg, hsl(${h1}, 65%, 30%) 0%, hsl(${h2}, 75%, 20%) 100%)
    `,
        backgroundBlendMode: "overlay, normal",
        boxShadow: "inset 0 0 40px rgba(0,0,0,0.4)",
    };
}
