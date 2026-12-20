// components/features/projects/project-edit-form.tsx
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
    Field,
    FieldLabel,
} from '@/components/ui/field';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { SeamlessInput } from '@/components/common/seamless-input.tsx';
import { SeamlessSelect } from '@/components/common/seamless-select.tsx';
import { Separator } from '@/components/ui/separator';
import {
    CheckIcon,
    SpinnerGapIcon,
    MapPinIcon,
    PushPinIcon,
    UserIcon,
    HashIcon,
    ClockIcon,
    ArrowSquareOutIcon,
    BookOpenIcon
} from '@phosphor-icons/react';
import { format } from 'date-fns';
import { cn } from '@/lib/utils';
import { STATUS_OPTIONS, DIMENSION_OPTIONS } from '@/config/project-form-options.ts'
import {Link, useNavigate} from "@tanstack/react-router";
import {ProjectOut, ProjectUpdate, StatusIn} from "@/api/nexuscore/model";
import {
    invalidateListProjectsV1GuildsMeProjectsGet,
    useCreateProjectStatusV1GuildsMeProjectsProjectIdStatusPost,
    usePartialUpdateProjectV1GuildsMeProjectsProjectIdPatch
} from "@/api/nexuscore/projects/projects.ts";
import {useQueryClient} from "@tanstack/react-query";

interface ProjectEditFormProps {
    project: ProjectOut;
    onSuccess?: () => void;
}

export function ProjectEditForm({ project, onSuccess }: ProjectEditFormProps) {
    const [formData, setFormData] = useState({
        name: project.name,
        description: project.description,
        status: project.status,
        dimension: project.dimension,
        owner_id: String(project.owner.thorny_id),
        pin_id: project.pin_id ? String(project.pin_id) : '',
    });

    const navigate = useNavigate();

    const queryClient = useQueryClient();
    const updateProject = usePartialUpdateProjectV1GuildsMeProjectsProjectIdPatch();
    const createStatus = useCreateProjectStatusV1GuildsMeProjectsProjectIdStatusPost();

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        const payload: ProjectUpdate = {};

        // Build the payload dynamically
        if (formData.name !== project.name) payload.name = formData.name;
        if (formData.description !== project.description) payload.description = formData.description;
        if (formData.dimension !== project.dimension) payload.dimension = formData.dimension;
        if (Number(formData.owner_id) !== project.owner.thorny_id) payload.owner_id = Number(formData.owner_id);

        const newPinId = formData.pin_id ? Number(formData.pin_id) : null;
        if (newPinId !== project.pin_id) payload.pin_id = newPinId;

        const hasProjectUpdates = Object.keys(payload).length > 0;
        const hasStatusUpdate = formData.status !== project.status;

        // Exit early ONLY if neither the project fields nor the status have changed
        if (!hasProjectUpdates && !hasStatusUpdate) return;

        try {
            // Collect mutation promises
            const mutationPromises: Promise<any>[] = [];

            if (hasProjectUpdates) {
                mutationPromises.push(
                    updateProject.mutateAsync({
                        projectId: project.project_id,
                        data: payload,
                    }, {
                        onSuccess: () => {
                            invalidateListProjectsV1GuildsMeProjectsGet(queryClient)
                        }
                    })
                );
            }

            if (hasStatusUpdate) {
                const statusPayload: StatusIn = { status: formData.status };
                mutationPromises.push(
                    createStatus.mutateAsync({
                        projectId: project.project_id,
                        data: statusPayload,
                    }, {
                        onSuccess: () => {
                            invalidateListProjectsV1GuildsMeProjectsGet(queryClient)
                        }
                    })
                );
            }

            // Await all queued updates concurrently
            await Promise.all(mutationPromises);

            // Call onSuccess callback only after all mutations complete successfully
            onSuccess?.();
        } catch (error) {
            // Handle failure state (e.g., toast notification or logging)
            console.error("Failed to update project or status:", error);
        }
    };

    return (
        <form onSubmit={handleSubmit} className="flex flex-col h-full bg-background/50">

            {/* --- 1. HEADER SECTION --- */}
            <div className="flex flex-col gap-6 p-6 pb-4 shrink-0">
                <div className="flex flex-col-reverse gap-2 lg:flex-row lg:items-center lg:justify-between lg:gap-4">
                    {/* Dummy element to catch initial auto-focus from Dialog. */}
                    <span tabIndex={0} className="sr-only" />

                    {/* Main Title */}
                    <Field className="flex-1 min-w-0">
                        <FieldLabel className="sr-only">Project Name</FieldLabel>
                        <SeamlessInput
                            value={formData.name}
                            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                            className="text-3xl lg:text-4xl font-bold tracking-tight text-foreground px-0 -ml-2 py-2 w-full wrap-break-word"
                            placeholder="Project Name"
                        />
                    </Field>

                    {/* Status Badge */}
                    {/* Mobile: Self-start to align left. Desktop: Self-center/auto to sit nicely */}
                    <Field className="w-fit self-start lg:self-center shrink-0">
                        <FieldLabel className="sr-only">Status</FieldLabel>
                        <SeamlessSelect
                            value={formData.status}
                            onValueChange={(val) => setFormData({ ...formData, status: val as any })}
                            options={STATUS_OPTIONS}
                        />
                    </Field>
                </div>

                {/* Header Metadata */}
                <div className="flex items-center gap-6 text-sm text-muted-foreground/80">
                    <div className="flex items-center gap-2">
                        <UserIcon weight="fill" className="text-primary/40" />
                        <span className="text-foreground/90 font-medium">{project.owner.username}</span>
                    </div>
                    <Separator orientation="vertical" className="h-4" />
                    <div className="flex items-center gap-2">
                        <ClockIcon weight="fill" className="text-primary/40" />
                        <span>{project.started_on ? format(new Date(project.started_on), 'MMM d, yyyy') : 'No Date'}</span>
                    </div>
                    <Separator orientation="vertical" className="h-4" />
                    <Link
                        to="/wiki/$slug"
                        params={{ slug: project.wiki_slug }}
                        className="flex items-center gap-2 hover:text-foreground transition-colors"
                    >
                        <BookOpenIcon weight="fill" className="text-primary/40" />
                        <span>Wiki page</span>
                        <ArrowSquareOutIcon className="h-3 w-3" />
                    </Link>
                </div>
            </div>

            <Separator className="mx-6 w-auto opacity-50 shrink-0" />

            {/* --- 2. MAIN CONTENT (Responsive Split) --- */}
            {/* Mobile: Single scroll container. Desktop: Flex row with independent scroll containers */}
            <div className="flex-1 flex flex-col lg:flex-row lg:overflow-hidden overflow-y-auto lg:overflow-y-hidden relative">

                {/* LEFT: Description */}
                <div className="flex-1 p-6 lg:overflow-y-auto h-auto lg:h-full">
                    <Field className="space-y-1">
                        <FieldLabel className="text-xs font-bold text-muted-foreground/50 uppercase tracking-wider">
                            About this project
                        </FieldLabel>
                        <SeamlessInput
                            as="textarea"
                            value={formData.description}
                            onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                            placeholder="Add a detailed description..."
                            className="text-base leading-7 min-h-fit text-foreground/80 ml-0 px-3 py-2"
                        />
                    </Field>
                </div>

                <Separator className="lg:hidden w-full opacity-50" />

                {/* RIGHT: Properties Panel */}
                <div className="lg:w-[320px] lg:h-full lg:border-l lg:border-border/40 lg:overflow-y-auto w-full h-auto bg-muted/10 p-6 space-y-8">
                    {/* Location Group */}
                    <div className="space-y-4">
                        <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
                            <MapPinIcon className="w-4 h-4 text-primary" />
                            <span>Location</span>
                        </div>

                        <div className="space-y-4 pl-1">
                            <Field className="space-y-1.5">
                                <FieldLabel className="text-[10px] uppercase font-bold text-muted-foreground/70">
                                    Dimension
                                </FieldLabel>
                                <SeamlessSelect
                                    value={formData.dimension}
                                    onValueChange={(val) => setFormData({ ...formData, dimension: val })}
                                    options={DIMENSION_OPTIONS}
                                    className="w-full justify-start h-8"
                                />
                            </Field>

                            <Field className="space-y-1.5">
                                <FieldLabel className="text-[10px] uppercase font-bold text-muted-foreground/70">
                                    Coordinates
                                </FieldLabel>
                                <Button
                                    variant="outline"
                                    // h-9 for touch target, h-8 for desktop
                                    className="w-full h-9 lg:h-8 px-2.5 justify-start text-xs font-mono bg-background/50 border-border/50 hover:bg-accent hover:text-accent-foreground group relative overflow-hidden"
                                    onClick={(e) => {
                                        e.preventDefault(); // Good practice if inside a form
                                        navigate({
                                            to: '/admin/map',
                                            search: { x: project.coordinates[0], z: project.coordinates[2] }
                                        });
                                    }}
                                >
                                    <HashIcon className="mr-2 h-3.5 w-3.5 text-muted-foreground group-hover:text-primary transition-colors shrink-0" />

                                    <span className="truncate flex-1 text-left">
                                        {project.coordinates?.length === 3
                                            ? project.coordinates.join(', ')
                                            : <span className="text-muted-foreground italic font-sans">No location set</span>
                                        }
                                    </span>

                                    {/* Desktop: "Edit on Map" slides in from right */}
                                    <div className="hidden lg:flex items-center gap-1.5 opacity-0 group-hover:translate-x-0 group-hover:opacity-100 transition-all duration-300 ease-out text-[10px] font-sans text-primary">
                                        <span>Edit on Map</span>
                                        <ArrowSquareOutIcon className="h-3 w-3" />
                                    </div>

                                    {/* Mobile: Simple icon always visible */}
                                    <ArrowSquareOutIcon className="lg:hidden ml-2 h-3.5 w-3.5 text-muted-foreground/70 shrink-0" />
                                </Button>

                            </Field>

                            <Field className="space-y-1.5">
                                <FieldLabel className="text-[10px] uppercase font-bold text-muted-foreground/70">
                                    Map Pin ID
                                </FieldLabel>
                                <div className="relative group">
                                    <PushPinIcon className="absolute left-2.5 top-2 h-3.5 w-3.5 text-muted-foreground group-focus-within:text-primary transition-colors" />
                                    <Input
                                        type="number"
                                        value={formData.pin_id}
                                        onChange={(e) => setFormData({ ...formData, pin_id: e.target.value })}
                                        className="pl-8 h-8 font-mono text-xs bg-background/50 border-border/50 focus:bg-background transition-colors"
                                        placeholder="Unlinked"
                                    />
                                </div>
                            </Field>
                        </div>
                    </div>

                    <Separator className="opacity-50" />

                    {/* Admin Group */}
                    <div className="space-y-4">
                        <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
                            <UserIcon className="w-4 h-4 text-primary" />
                            <span>Administration</span>
                        </div>

                        <div className="space-y-4 pl-1">
                            <Field className="space-y-1.5">
                                <FieldLabel className="text-[10px] uppercase font-bold text-muted-foreground/70">
                                    Owner
                                </FieldLabel>
                                <Select
                                    value={formData.owner_id}
                                    onValueChange={(val) => setFormData({ ...formData, owner_id: val })}
                                >
                                    <SelectTrigger className="h-8 text-xs bg-background/50 border-border/50">
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value={String(project.owner.thorny_id)}>
                                            {project.owner.username}
                                        </SelectItem>
                                    </SelectContent>
                                </Select>
                            </Field>
                        </div>
                    </div>
                    {/* Extra padding for mobile scroll */}
                    <div className="h-4 lg:hidden" />
                </div>
            </div>

            {/* --- 3. FOOTER --- */}
            <div className="p-4 border-t bg-background/95 flex justify-between items-center shrink-0">
                <Button
                    type="button"
                    variant="ghost"
                    onClick={() => updateProject.reset()}
                    className="text-muted-foreground hover:text-destructive transition-colors text-xs"
                >
                    Discard Changes
                </Button>

                <Button
                    type="submit"
                    disabled={updateProject.isPending}
                    className={cn(
                        "min-w-[120px] transition-all",
                        updateProject.isSuccess && "bg-green-600 hover:bg-green-700"
                    )}
                >
                    {updateProject.isPending ? (
                        <SpinnerGapIcon className="mr-2 h-4 w-4 animate-spin" />
                    ) : updateProject.isSuccess ? (
                        <>
                            <CheckIcon className="mr-2 h-4 w-4" />
                            Saved
                        </>
                    ) : (
                        "Save Project"
                    )}
                </Button>
            </div>
        </form>
    );
}
