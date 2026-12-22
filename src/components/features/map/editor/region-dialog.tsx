import React from "react";
import { PolygonIcon } from "@phosphor-icons/react";

import { REGION_COLOURS } from "@/components/features/map/config/region-colours.ts";
import { useEditor } from "@/components/features/map/editor/editor-context.ts";
import { EditorDialogFrame } from "@/components/features/map/editor/place-form-dialog.tsx";
import type { Region } from "@/components/features/map/types";
import { Button } from "@/components/ui/button.tsx";
import { Field, FieldLabel, FieldTitle } from "@/components/ui/field.tsx";
import { Input } from "@/components/ui/input.tsx";
import { cn } from "@/lib/utils.ts";

/** A region's name and colour. */
export function RegionDialog({ region, isNew, onClose }: { region: Region; isNew: boolean; onClose: () => void }) {
    const id = React.useId();
    const { edits, setMode, selectRegion } = useEditor();
    const [name, setName] = React.useState(region.name);
    const [color, setColor] = React.useState(region.color);
    const trimmed = name.trim();
    // Regions from before may have a colour of their own
    const colours = REGION_COLOURS.includes(region.color) ? REGION_COLOURS : [region.color, ...REGION_COLOURS];

    async function save() {
        if (isNew || trimmed !== region.name || color !== region.color) {
            await edits.saveRegion({ ...region, name: trimmed, color }, isNew ? `Add ${trimmed}` : `Edit ${region.name}`);
        }
        onClose();
        if (!isNew) return;
        // Ready to adjust its corners
        setMode("regions");
        selectRegion(region.id);
    }

    return (
        <EditorDialogFrame
            icon={PolygonIcon}
            title={isNew ? "New region" : region.name}
            description="Regions aren't saved yet: they're gone when the page reloads."
            onClose={onClose}
        >
            <form
                className="flex flex-col gap-4"
                onSubmit={(event) => {
                    event.preventDefault();
                    if (trimmed) void save();
                }}
            >
                <Field>
                    <FieldLabel htmlFor={id}>Name</FieldLabel>
                    <Input id={id} value={name} onChange={(event) => setName(event.target.value)} autoComplete="off" />
                </Field>
                <Field>
                    <FieldTitle>Colour</FieldTitle>
                    <div role="group" aria-label="Colour" className="flex flex-wrap gap-2">
                        {colours.map((option) => (
                            <button
                                key={option}
                                type="button"
                                aria-label={option}
                                aria-pressed={color === option}
                                onClick={() => setColor(option)}
                                style={{ backgroundColor: option }}
                                className={cn(
                                    "size-8 cursor-pointer rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring",
                                    color === option && "outline-2 outline-offset-2 outline-white",
                                )}
                            />
                        ))}
                    </div>
                </Field>
                <div className="flex justify-end gap-2">
                    <Button type="button" variant="ghost" onClick={onClose}>
                        Cancel
                    </Button>
                    <Button type="submit" disabled={!trimmed}>
                        {isNew ? "Add region" : "Save"}
                    </Button>
                </div>
            </form>
        </EditorDialogFrame>
    );
}
