import React from "react";
import { CastleTurretIcon } from "@phosphor-icons/react";
import { toast } from "sonner";

import type { UserOut } from "@/api/nexuscore/model";
import { PlayerPicker } from "@/components/admin/player-picker.tsx";
import { PlayerName, playerFromUser } from "@/components/admin/player-row.tsx";
import { useBaseMap } from "@/components/features/map/core/base-map-context.ts";
import { useEditor, type EditorSpot } from "@/components/features/map/editor/editor-context.ts";
import { PlaceFormDialog } from "@/components/features/map/editor/place-form-dialog.tsx";
import { ProjectDialog } from "@/components/features/projects/project-dialog.tsx";
import { Button } from "@/components/ui/button.tsx";
import { Field, FieldTitle } from "@/components/ui/field.tsx";
import { dimensionLayer } from "@/lib/dimensions.ts";
import { getApiErrorMessage } from "@/lib/nexuscore-errors.ts";

export function NewProjectDialog({ spot, onClose }: { spot: EditorSpot; onClose: () => void }) {
    const { edits } = useEditor();
    const { reveal } = useBaseMap();
    const [owner, setOwner] = React.useState<UserOut | null>(null);

    return (
        <PlaceFormDialog
            icon={CastleTurretIcon}
            title="New project"
            description="Also makes an unpublished wiki page. Projects can't be deleted yet."
            values={{ name: "", description: "", ...spot }}
            submitLabel="Add project"
            incomplete={!owner}
            onClose={onClose}
            onSubmit={async (values) => {
                if (!owner) return false;
                try {
                    const project = await edits.createProject({ ...values, owner_id: owner.thorny_id, pin_id: null });
                    const [x, , z] = values.coordinates;
                    reveal({ id: `project:${project.project_id}`, name: values.name, kind: "projects", layer: dimensionLayer(values.dimension), x, z });
                    toast.success(`${values.name} added`);
                    return true;
                } catch (error) {
                    toast.error("Couldn't add the project", { description: getApiErrorMessage(error, "Try again.") });
                    return false;
                }
            }}
        >
            <Field>
                <FieldTitle>Owner</FieldTitle>
                <div className="flex items-center gap-2">
                    {owner && <PlayerName player={playerFromUser(owner)} withGamertag />}
                    <PlayerPicker onSelect={setOwner} excludeId={owner?.thorny_id} align="start">
                        <Button type="button" variant="outline" size="sm" className={owner ? "ml-auto" : undefined}>
                            {owner ? "Change" : "Choose a player"}
                        </Button>
                    </PlayerPicker>
                </div>
            </Field>
        </PlaceFormDialog>
    );
}

/** The same dialog as on the Projects page. Its changes can be undone here. */
export function EditProjectDialog({ id, onClose }: { id: number; onClose: () => void }) {
    const { edits } = useEditor();
    const { projects } = useBaseMap();

    return (
        <ProjectDialog
            project={projects.find((project) => project.project_id === id)}
            open
            inEditor
            onOpenChange={(open) => !open && onClose()}
            onSave={async (project, changes) => {
                if (!(await edits.updateProject(project, changes, `Edit ${project.name}`))) throw new Error("Not saved");
            }}
        />
    );
}
