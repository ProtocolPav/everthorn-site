import React from "react";
import { useForm } from "@tanstack/react-form";
import type { Icon } from "@phosphor-icons/react";

import { CoordinateInput } from "@/components/common/coordinate-input.tsx";
import { SeamlessSelect } from "@/components/common/seamless-select.tsx";
import { DimensionIcon } from "@/components/admin/dimension.tsx";
import { IconTile } from "@/components/admin/item-row.tsx";
import { placeFormSchema, type PlaceFormValues } from "@/components/features/map/schemas/place-form.ts";
import { Button } from "@/components/ui/button.tsx";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog.tsx";
import { Field, FieldError, FieldLabel } from "@/components/ui/field.tsx";
import { Input } from "@/components/ui/input.tsx";
import { Textarea } from "@/components/ui/textarea.tsx";
import { DIMENSIONS } from "@/lib/dimensions.ts";
import type { Coordinates } from "@/lib/coordinates.ts";

const DIMENSION_OPTIONS = DIMENSIONS.map(({ value, label }) => ({
    value,
    label,
    renderIcon: () => <DimensionIcon dimension={value} className="size-3.5" />,
}));

interface EditorDialogFrameProps {
    icon: Icon;
    title: string;
    description: string;
    onClose: () => void;
    children: React.ReactNode;
}

/** The look of the editor's small dialogs. */
export function EditorDialogFrame({ icon: TitleIcon, title, description, onClose, children }: EditorDialogFrameProps) {
    return (
        <Dialog open onOpenChange={(open) => !open && onClose()}>
            <DialogContent className="max-h-[calc(100dvh-2rem)] gap-4 overflow-y-auto rounded-2xl border-0 bg-card p-4 sm:max-w-md">
                <div className="flex items-center gap-3 pr-8">
                    <IconTile>
                        <TitleIcon />
                    </IconTile>
                    <div className="min-w-0">
                        <DialogTitle className="truncate text-base leading-6 font-bold">{title}</DialogTitle>
                        <DialogDescription className="text-xs">{description}</DialogDescription>
                    </div>
                </div>
                {children}
            </DialogContent>
        </Dialog>
    );
}

interface PlaceFormDialogProps extends Omit<EditorDialogFrameProps, "children"> {
    values: PlaceFormValues;
    submitLabel: string;
    /** Something outside the form is still missing. */
    incomplete?: boolean;
    /** Resolves to whether it worked. The dialog stays open if it didn't. */
    onSubmit: (values: PlaceFormValues) => Promise<boolean>;
    /** Fields only this kind of place has. They go above the shared ones. */
    children?: React.ReactNode;
    /** Goes under the fields. */
    note?: React.ReactNode;
}

/** The form for anything with a place on the map. */
export function PlaceFormDialog({ values, submitLabel, incomplete = false, onSubmit, children, note, ...frame }: PlaceFormDialogProps) {
    const id = React.useId();
    const form = useForm({
        defaultValues: values,
        validators: { onSubmit: placeFormSchema },
        onSubmit: async ({ value }) => {
            if (await onSubmit(placeFormSchema.parse(value))) frame.onClose();
        },
    });

    return (
        <EditorDialogFrame {...frame}>
            <form
                noValidate
                className="flex flex-col gap-4"
                onSubmit={(event) => {
                    event.preventDefault();
                    void form.handleSubmit();
                }}
            >
                <form.Field name="name">
                    {(field) => (
                        <Field>
                            <FieldLabel htmlFor={`${id}-name`}>Name</FieldLabel>
                            <Input
                                id={`${id}-name`}
                                value={field.state.value}
                                onChange={(event) => field.handleChange(event.target.value)}
                                aria-invalid={field.state.meta.errors.length > 0}
                                autoComplete="off"
                            />
                            <FieldError errors={field.state.meta.errors} />
                        </Field>
                    )}
                </form.Field>
                {children}
                <form.Field name="description">
                    {(field) => (
                        <Field>
                            <FieldLabel htmlFor={`${id}-description`}>Description</FieldLabel>
                            <Textarea
                                id={`${id}-description`}
                                value={field.state.value}
                                onChange={(event) => field.handleChange(event.target.value)}
                                className="min-h-20"
                            />
                        </Field>
                    )}
                </form.Field>
                <div className="flex flex-wrap gap-4">
                    <form.Field name="coordinates">
                        {(field) => (
                            <Field className="w-auto">
                                <FieldLabel>Coordinates</FieldLabel>
                                <CoordinateInput
                                    value={field.state.value as Coordinates}
                                    onChange={(coordinates) => field.handleChange(coordinates)}
                                    isInvalid={field.state.meta.errors.length > 0}
                                />
                                <FieldError errors={field.state.meta.errors} />
                            </Field>
                        )}
                    </form.Field>
                    <form.Field name="dimension">
                        {(field) => (
                            <Field className="w-auto">
                                <FieldLabel>Dimension</FieldLabel>
                                <SeamlessSelect value={field.state.value} onValueChange={field.handleChange} options={DIMENSION_OPTIONS} className="h-9" />
                            </Field>
                        )}
                    </form.Field>
                </div>
                {note}
                <form.Subscribe selector={(state) => state.isSubmitting}>
                    {(isSubmitting) => (
                        <div className="flex justify-end gap-2">
                            <Button type="button" variant="ghost" onClick={frame.onClose}>
                                Cancel
                            </Button>
                            <Button type="submit" disabled={isSubmitting || incomplete}>
                                {isSubmitting ? "Saving…" : submitLabel}
                            </Button>
                        </div>
                    )}
                </form.Subscribe>
            </form>
        </EditorDialogFrame>
    );
}
