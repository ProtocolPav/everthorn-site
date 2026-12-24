import React from "react";
import { CastleTurretIcon, MapPinIcon, PushPinIcon, StorefrontIcon, TreeIcon } from "@phosphor-icons/react";
import { toast } from "sonner";

import type { PinOut } from "@/api/nexuscore/model";
import { useBaseMap } from "@/components/features/map/core/base-map-context.ts";
import { useEditor, type EditorSpot } from "@/components/features/map/editor/editor-context.ts";
import { projectThing } from "@/components/features/map/editor/editor-things.tsx";
import { PlaceFormDialog } from "@/components/features/map/editor/place-form-dialog.tsx";
import { PIN_KINDS } from "@/components/features/map/lib/map-search.ts";
import { changedFields } from "@/components/features/map/lib/place-changes.ts";
import type { PlaceFormValues } from "@/components/features/map/schemas/place-form.ts";
import { Button } from "@/components/ui/button.tsx";
import { Field, FieldTitle } from "@/components/ui/field.tsx";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs.tsx";
import { dimensionLayer } from "@/lib/dimensions.ts";
import { getApiErrorMessage } from "@/lib/nexuscore-errors.ts";

const PIN_TYPES = [
    { value: "relic", label: "Landmark", icon: MapPinIcon },
    { value: "farm", label: "Farm", icon: TreeIcon },
    { value: "shop", label: "Shop", icon: StorefrontIcon },
];

function PinTypeField({ value, onChange }: { value: string; onChange: (type: string) => void }) {
    return (
        <Field>
            <FieldTitle>Type</FieldTitle>
            <Tabs value={value} onValueChange={onChange}>
                <TabsList aria-label="Type of pin" className="w-full">
                    {PIN_TYPES.map(({ value, label, icon: TypeIcon }) => (
                        <TabsTrigger key={value} value={value}>
                            <TypeIcon /> {label}
                        </TabsTrigger>
                    ))}
                </TabsList>
            </Tabs>
        </Field>
    );
}

/** Makes sure a pin can be seen after it was saved, also when it changed its type or dimension. */
function useShowPin() {
    const { reveal } = useBaseMap();
    return (id: number, type: string, { name, dimension, coordinates: [x, , z] }: PlaceFormValues) =>
        reveal({ id: `pin:${id}`, name, kind: PIN_KINDS[type], layer: dimensionLayer(dimension), x, z });
}

export function NewPinDialog({ spot, onClose }: { spot: EditorSpot; onClose: () => void }) {
    const { edits } = useEditor();
    const show = useShowPin();
    const [type, setType] = React.useState("relic");

    return (
        <PlaceFormDialog
            icon={PushPinIcon}
            title="New pin"
            description="Shows on the public map right away. Pins can't be deleted yet."
            values={{ name: "", description: "", ...spot }}
            submitLabel="Add pin"
            onClose={onClose}
            onSubmit={async (values) => {
                try {
                    const pin = await edits.createPin({ ...values, pin_type: type });
                    show(pin.id, type, values);
                    toast.success(`${values.name} added`);
                    return true;
                } catch (error) {
                    toast.error("Couldn't add the pin", { description: getApiErrorMessage(error, "Try again.") });
                    return false;
                }
            }}
        >
            <PinTypeField value={type} onChange={setType} />
        </PlaceFormDialog>
    );
}

export function EditPinDialog({ id, onClose }: { id: number; onClose: () => void }) {
    const { pins } = useBaseMap();
    const pin = pins.find((other) => other.id === id);
    return pin ? <EditPinForm key={id} pin={pin} onClose={onClose} /> : null;
}

function EditPinForm({ pin, onClose }: { pin: PinOut; onClose: () => void }) {
    const { edits, openDialog } = useEditor();
    const { projects } = useBaseMap();
    const show = useShowPin();
    const [type, setType] = React.useState(pin.pin_type);
    // What was there when it opened, so only what's changed here is saved
    const [saved] = React.useState({ name: pin.name, description: pin.description, dimension: pin.dimension, coordinates: pin.coordinates });
    const project = projects.find((other) => other.pin_id === pin.id);

    return (
        <PlaceFormDialog
            icon={PushPinIcon}
            title={pin.name}
            description={`Pin #${pin.id}`}
            values={saved}
            submitLabel="Save"
            onClose={onClose}
            onSubmit={async (values) => {
                const changes = changedFields({ ...saved, pin_type: pin.pin_type }, { ...values, pin_type: type });
                if (Object.keys(changes).length === 0) return true;
                const worked = await edits.updatePin(pin, changes, `Edit ${pin.name}`);
                if (worked) show(pin.id, type, values);
                return worked;
            }}
            note={
                project && (
                    <div className="flex items-center gap-2 rounded-xl bg-row p-3 text-xs text-muted-foreground">
                        <CastleTurretIcon className="size-4 shrink-0" />
                        <p className="min-w-0 flex-1">
                            Stands for <span className="text-foreground">{project.name}</span>. They move together.
                        </p>
                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => openDialog({ type: "edit", thing: projectThing, id: project.project_id })}
                        >
                            Open project
                        </Button>
                    </div>
                )
            }
        >
            <PinTypeField value={type} onChange={setType} />
        </PlaceFormDialog>
    );
}
