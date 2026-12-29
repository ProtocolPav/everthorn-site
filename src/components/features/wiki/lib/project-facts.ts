import { formatDuration, intervalToDuration } from "date-fns";

import type { PageOut, ProfileOut, ProjectOut } from "@/api/nexuscore/model";
import { projectDate } from "@/lib/projects.ts";

/** "3 years, 8 months", "2 months" or "17 days". Null when the dates are the wrong way round. */
export function timeBetween(start: Date, end: Date): string | null {
    if (end < start) return null;
    const { years = 0, months = 0, days = 0 } = intervalToDuration({ start, end });
    if (years || months) return formatDuration({ years, months }, { delimiter: ", " });
    return days > 1 ? formatDuration({ days }) : "a day";
}

export interface ProjectProgress {
    /** "Building for 3 years, 8 months", or what else there is to say about it. */
    title: string;
    start: { label: string; date: Date };
    /** Where it ended; null while it goes on, and undefined when nobody wrote it down. */
    end?: { label: string; date: Date } | null;
}

/** How far along a project is, from the dates it has. */
export function projectProgress(project: Pick<ProjectOut, "status" | "status_since" | "started_on" | "completed_on">, now: Date): ProjectProgress {
    const since = new Date(project.status_since);
    const start = { label: "Started", date: projectDate(project) };

    switch (project.status) {
        case "pending":
            return { title: "Waiting for a yes", start: { label: "Applied", date: since } };
        case "abandoned":
            return { title: "Anyone can take the lead", start, end: project.started_on ? { label: "Stopped", date: since } : undefined };
        case "completed": {
            if (!project.completed_on || !project.started_on) return { title: "It's finished", start };
            const completed = new Date(project.completed_on);
            const time = timeBetween(start.date, completed);
            return { title: time ? `Built in ${time}` : "It's finished", start, end: { label: "Completed", date: completed } };
        }
        default: {
            const time = timeBetween(start.date, now);
            return { title: time ? `Building for ${time}` : "Being built", start, end: null };
        }
    }
}

/** What NexusCore fills in for people who never wrote a profile. */
const DEFAULT_NAME = "My Character";
const DEFAULT_ROLE = "Adventurer";

/** "Throden Goldkin, Banished King": who someone plays, if they wrote that in their profile. */
export function characterLine(profile: Pick<ProfileOut, "character_name" | "character_role"> | null | undefined): string | null {
    const name = profile?.character_name?.trim();
    if (!name || name === DEFAULT_NAME) return null;
    const role = profile?.character_role?.trim();
    return role && role !== DEFAULT_ROLE ? `${name}, ${role}` : name;
}

/** The other projects of a project's lead, the ones being built first. */
export function alsoLeads<T extends Pick<PageOut, "slug" | "project">>(page: T, pages: T[]): T[] {
    const lead = page.project?.owner.thorny_id;
    const order = ["ongoing", "completed"];
    return pages
        .filter(({ slug, project }) => slug !== page.slug && project?.owner.thorny_id === lead && order.includes(project!.status))
        .sort((a, b) => order.indexOf(a.project!.status) - order.indexOf(b.project!.status) || projectDate(b.project!).getTime() - projectDate(a.project!).getTime());
}
