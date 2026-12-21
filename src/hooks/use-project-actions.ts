import { createElement } from "react";
import { ArrowCounterClockwiseIcon, CheckCircleIcon } from "@phosphor-icons/react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import type { ProjectOut, ProjectUpdate, StatusEnum } from "@/api/nexuscore/model";
import {
    createProjectStatusV1GuildsMeProjectsProjectIdStatusPost,
    invalidateListProjectsV1GuildsMeProjectsGet,
    partialUpdateProjectV1GuildsMeProjectsProjectIdPatch,
} from "@/api/nexuscore/projects/projects.ts";
import { projectStatusLabel } from "@/lib/projects.ts";
import { adminToast } from "@/components/admin/toast.tsx";

/**
 * Changing projects from the admin: approve an application, set a status, or
 * save edits. Each one refreshes the project list and says what happened.
 */
export function useProjectActions() {
    const queryClient = useQueryClient();
    const refresh = () => invalidateListProjectsV1GuildsMeProjectsGet(queryClient);

    async function setStatus(project: Pick<ProjectOut, "project_id" | "name" | "status">, status: StatusEnum, undoable = true) {
        const previous = project.status;
        try {
            await createProjectStatusV1GuildsMeProjectsProjectIdStatusPost(project.project_id, { status });
        } catch (error) {
            toast.error(`Couldn't update ${project.name}`, { description: error instanceof Error ? error.message : undefined });
            throw error;
        } finally {
            await refresh();
        }

        const approved = previous === "pending" && status === "ongoing";
        adminToast({
            title: approved ? `${project.name} approved` : `${project.name} is now ${projectStatusLabel(status)}`,
            description: approved ? "It's Ongoing now." : `It was ${projectStatusLabel(previous)}.`,
            tone: undoable ? "green" : "grey",
            icon: createElement(undoable ? CheckCircleIcon : ArrowCounterClockwiseIcon),
            onUndo: undoable ? () => void setStatus({ ...project, status }, previous, false) : undefined,
        });
    }

    async function update(project: Pick<ProjectOut, "project_id" | "name">, changes: ProjectUpdate) {
        try {
            await partialUpdateProjectV1GuildsMeProjectsProjectIdPatch(project.project_id, changes);
        } catch (error) {
            toast.error(`Couldn't save ${project.name}`, { description: error instanceof Error ? error.message : undefined });
            throw error;
        } finally {
            await refresh();
        }
    }

    return { setStatus, update, approve: (project: ProjectOut) => setStatus(project, "ongoing") };
}
