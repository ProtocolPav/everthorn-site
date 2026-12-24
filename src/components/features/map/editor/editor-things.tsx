import { CastleTurretIcon, PushPinIcon } from "@phosphor-icons/react";

import type { EditorThing } from "@/components/features/map/editor/editor-context.ts";
import { EditPinDialog, NewPinDialog } from "@/components/features/map/editor/pin-dialogs.tsx";
import { EditProjectDialog, NewProjectDialog } from "@/components/features/map/editor/project-dialogs.tsx";

/** On another block, at the same height. */
function movedTo(coordinates: number[], { x, z }: { x: number; z: number }) {
    return [x, coordinates[1], z];
}

const pinThing: EditorThing = {
    id: "pin",
    label: "Pin",
    icon: PushPinIcon,
    move: (edits, id, to, { pins }) => {
        const pin = pins.find((other) => other.id === id);
        if (pin) void edits.updatePin(pin, { coordinates: movedTo(pin.coordinates, to) }, `Move ${pin.name}`);
    },
    EditDialog: EditPinDialog,
    NewDialog: NewPinDialog,
};

export const projectThing: EditorThing = {
    id: "project",
    label: "Project",
    icon: CastleTurretIcon,
    move: (edits, id, to, { projects }) => {
        const project = projects.find((other) => other.project_id === id);
        if (project) void edits.updateProject(project, { coordinates: movedTo(project.coordinates, to) }, `Move ${project.name}`);
    },
    EditDialog: EditProjectDialog,
    NewDialog: NewProjectDialog,
};

/** Everything with a marker that can be edited. */
export const EDITOR_THINGS: EditorThing[] = [pinThing, projectThing];

/** What a marker stands for, or `null` when it can't be edited, like a player. */
export function thingOf(markerId: string | null | undefined): { thing: EditorThing; id: number } | null {
    const [prefix, id] = markerId?.split(":") ?? [];
    const thing = EDITOR_THINGS.find((other) => other.id === prefix);
    return thing && Number.isFinite(Number(id)) ? { thing, id: Number(id) } : null;
}
