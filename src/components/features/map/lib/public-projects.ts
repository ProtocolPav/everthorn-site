import type { ProjectOut } from "@/api/nexuscore/model";

/** The projects visitors see on the map: a pending one is still an application. */
export function publicProjects(projects: ProjectOut[]): ProjectOut[] {
    return projects.filter(({ status }) => status !== "pending");
}
