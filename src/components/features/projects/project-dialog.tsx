import { lazy, Suspense, useEffect, useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import {
    ArrowSquareOutIcon,
    CheckCircleIcon,
    CheckIcon,
    ClockIcon,
    HammerIcon,
    HandWavingIcon,
    TrashIcon,
    XIcon,
} from "@phosphor-icons/react";
import { formatDate } from "date-fns";

import type { ProjectOut, ProjectUpdate, StatusEnum, UserOut } from "@/api/nexuscore/model";
import { useGetGuildV1GuildsMeGet } from "@/api/nexuscore/guilds/guilds.ts";
import { useListPinsV1PinsGet } from "@/api/nexuscore/pins/pins.ts";
import { useProjectActions } from "@/components/features/projects/hooks/use-project-actions.ts";
import { cn } from "@/lib/utils.ts";
import { DIMENSIONS, dimensionLayer, layerDimension } from "@/lib/dimensions.ts";
import { PROJECT_STATUS_LABEL, projectStatusLabel } from "@/lib/projects.ts";
import { Button } from "@/components/ui/button.tsx";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog.tsx";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select.tsx";
import { Textarea } from "@/components/ui/textarea.tsx";
import { CoordinateInput } from "@/components/common/coordinate-input.tsx";
import { SeamlessSelect, type SeamlessSelectOption } from "@/components/common/seamless-select.tsx";
import { ComingSoonTooltip } from "@/components/admin/coming-soon.tsx";
import { DimensionIcon } from "@/components/admin/dimension.tsx";
import { IconTile } from "@/components/admin/item-row.tsx";
import { PlayerName, playerFromUser } from "@/components/admin/player-row.tsx";
import { PlayerPicker } from "@/components/admin/player-picker.tsx";
import { projectStatusTone, toneText } from "@/components/admin/tone.ts";
import { LocationMapPicker } from "@/components/features/map/picker/location-picker.tsx";
import { ProjectCover, ProjectStatusTag } from "./project-parts.tsx";

// The map needs the browser, and is a lot to load for the rest of the page
const ProjectMap = lazy(() => import("@/components/features/map/embed/project-map.tsx").then((module) => ({ default: module.ProjectMap })));

const STATUS_ICON: Record<StatusEnum, React.ElementType> = {
    pending: ClockIcon,
    ongoing: HammerIcon,
    completed: CheckCircleIcon,
    abandoned: HandWavingIcon,
};

/**
 * The select trigger's tint per status. Written out with `dark:` because the
 * shadcn trigger sets its own dark background.
 */
const STATUS_TRIGGER: Record<StatusEnum, string> = {
    pending: "bg-amber-500/10 dark:bg-amber-500/10 dark:hover:bg-amber-500/15",
    ongoing: "bg-project-ongoing/10 dark:bg-project-ongoing/10 dark:hover:bg-project-ongoing/15",
    completed: "bg-project-completed/10 dark:bg-project-completed/10 dark:hover:bg-project-completed/15",
    abandoned: "bg-project-available/10 dark:bg-project-available/10 dark:hover:bg-project-available/15",
};

/** Status as a badge-like select, each in its status colour. */
const STATUS_OPTIONS: SeamlessSelectOption[] = (["pending", "ongoing", "completed", "abandoned"] as StatusEnum[]).map((status) => ({
    value: status,
    label: PROJECT_STATUS_LABEL[status],
    icon: STATUS_ICON[status],
    iconClassName: cn("opacity-100", toneText[projectStatusTone(status)]),
    triggerClassName: cn("border-transparent", toneText[projectStatusTone(status)], STATUS_TRIGGER[status]),
}));

/** Dimensions with the blocks the live map uses for them. */
const DIMENSION_OPTIONS: SeamlessSelectOption[] = DIMENSIONS.map((option) => ({
    value: option.value,
    label: option.label,
    renderIcon: () => <DimensionIcon dimension={option.value} className="size-3.5" />,
    triggerClassName: "border-transparent bg-muted/50 text-foreground dark:bg-muted/50 dark:hover:bg-muted",
}));

const NO_PIN = "none";

interface Draft {
    name: string;
    description: string;
    status: StatusEnum;
    dimension: string;
    coordinates: number[];
    owner: Pick<UserOut, "thorny_id" | "whitelist" | "gamertag" | "username" | "xuid" | "patron">;
    pin_id: number | null;
}

function draftFrom(project: ProjectOut): Draft {
    return {
        name: project.name,
        description: project.description,
        status: project.status,
        dimension: project.dimension,
        coordinates: project.coordinates,
        owner: project.owner,
        pin_id: project.pin_id,
    };
}

/** The fields that differ from the saved project, as a NexusCore update. */
function changesFrom(project: ProjectOut, draft: Draft): ProjectUpdate {
    const changes: ProjectUpdate = {};
    if (draft.name.trim() !== project.name) changes.name = draft.name.trim();
    if (draft.description !== project.description) changes.description = draft.description;
    if (draft.dimension !== project.dimension) changes.dimension = draft.dimension;
    if (draft.coordinates.join() !== project.coordinates.join()) changes.coordinates = draft.coordinates;
    if (draft.owner.thorny_id !== project.owner.thorny_id) changes.owner_id = draft.owner.thorny_id;
    if (draft.pin_id !== project.pin_id) changes.pin_id = draft.pin_id;
    return changes;
}

interface ProjectDialogProps {
    project: ProjectOut | undefined;
    open: boolean;
    onOpenChange: (open: boolean) => void;
    /** Saves the changed fields in another way, like the Map Editor, which can undo them. Throws if it fails. */
    onSave?: (project: ProjectOut, changes: ProjectUpdate) => Promise<void>;
}

/**
 * One project, centred: links, its cover and what is around it on the map, the
 * approval bar while it is pending, the description and its details. Edits are kept until Save.
 */
export function ProjectDialog({ project, open, onOpenChange, onSave }: ProjectDialogProps) {
    return (
        <Dialog open={open && Boolean(project)} onOpenChange={onOpenChange}>
            <DialogContent
                showCloseButton={false}
                className="max-h-[calc(100dvh-2rem)] gap-2 overflow-y-auto rounded-2xl border-0 bg-card p-2 sm:max-w-4xl [--surface:var(--card)]"
            >
                {project && <ProjectDialogBody key={project.project_id} project={project} onSave={onSave} onDone={() => onOpenChange(false)} />}
            </DialogContent>
        </Dialog>
    );
}

function ProjectDialogBody({ project, onSave, onDone }: Pick<ProjectDialogProps, "onSave"> & { project: ProjectOut; onDone: () => void }) {
    const [draft, setDraft] = useState<Draft>(() => draftFrom(project));
    const [saving, setSaving] = useState(false);
    const actions = useProjectActions();
    const guild = useGetGuildV1GuildsMeGet();
    const pins = useListPinsV1PinsGet();

    // A save or an approval elsewhere changes the project: start again from it.
    useEffect(() => setDraft(draftFrom(project)), [project]);

    const changes = useMemo(() => changesFrom(project, draft), [project, draft]);
    const statusChanged = draft.status !== project.status;
    const changeCount = Object.keys(changes).length + (statusChanged ? 1 : 0);
    const canSave = changeCount > 0 && draft.name.trim().length > 0 && draft.coordinates.every(Number.isFinite);
    const threadUrl =
        project.thread_id && guild.data ? `https://discord.com/channels/${guild.data.guild_id}/${project.thread_id}` : undefined;
    const linkedPin = pins.data?.find((pin) => pin.id === draft.pin_id);

    async function save() {
        setSaving(true);
        try {
            if (Object.keys(changes).length) await (onSave ?? actions.update)(project, changes);
            if (statusChanged) await actions.setStatus(project, draft.status);
            onDone();
        } catch {
            // The action already showed the error; keep the dialog open with the edits.
        } finally {
            setSaving(false);
        }
    }

    async function approve() {
        await actions.approve(project);
    }

    return (
        <>
            <DialogClose asChild>
                <Button variant="ghost" size="icon-sm" className="absolute top-3 right-3" aria-label="Close">
                    <XIcon />
                </Button>
            </DialogClose>
            <div className="flex flex-wrap items-start justify-between gap-3 pt-1 pr-11 pl-2">
                <div className="flex min-w-0 flex-col gap-0.5">
                    <div className="flex min-w-0 items-center gap-2">
                        <DialogTitle className="truncate text-xl leading-7 font-bold">{project.name}</DialogTitle>
                        <ProjectStatusTag status={project.status} />
                    </div>
                    <DialogDescription className="text-xs">
                        Project #{project.project_id} ·{" "}
                        {project.status === "pending"
                            ? `applied ${formatDate(new Date(project.status_since), "MMM d, yyyy")}`
                            : project.started_on
                              ? `started ${formatDate(new Date(project.started_on), "MMM d, yyyy")}`
                              : "not started"}
                    </DialogDescription>
                </div>
                <div className="flex flex-wrap gap-2">
                    <Button variant="outline" size="sm" asChild>
                        <Link to="/wiki/$slug" params={{ slug: project.wiki_slug }} target="_blank">
                            <ArrowSquareOutIcon />
                            Wiki page
                        </Link>
                    </Button>
                    {threadUrl && (
                        <Button variant="outline" size="sm" asChild>
                            <a href={threadUrl} target="_blank" rel="noreferrer">
                                <ArrowSquareOutIcon />
                                Discord thread
                            </a>
                        </Button>
                    )}
                </div>
            </div>

            {/* Without a cover, the map gets all the room */}
            <div className={cn("grid gap-2", project.cover_image && "md:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)]")}>
                {project.cover_image && <ProjectCover project={project} className="h-32 rounded-xl md:h-56" />}
                <div className="h-56">
                    <Suspense fallback={<div className="size-full animate-pulse rounded-xl bg-muted" />}>
                        <ProjectMap project={project} coordinates={draft.coordinates} dimension={draft.dimension} />
                    </Suspense>
                </div>
            </div>

            {project.status === "pending" && (
                <div className="flex flex-wrap items-center gap-3 rounded-xl bg-amber-500/[0.06] px-3 py-2.5 ring-1 ring-amber-500/20 ring-inset">
                    <IconTile tone="amber">
                        <ClockIcon />
                    </IconTile>
                    <div className="min-w-48 flex-1">
                        <p className="text-sm leading-5 font-bold">Waiting for approval</p>
                        <p className="text-xs leading-4 text-muted-foreground">Approving sets it to Ongoing.</p>
                    </div>
                    <ComingSoonTooltip reason="Needs a Declined status in NexusCore.">
                        <Button variant="outline" size="sm" disabled>
                            Decline
                        </Button>
                    </ComingSoonTooltip>
                    <Button size="sm" onClick={approve}>
                        <CheckIcon />
                        Approve
                    </Button>
                </div>
            )}

            <div className="grid gap-2 md:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
                <section className="flex flex-col gap-2 rounded-xl bg-row p-3">
                    <SectionLabel htmlFor="project-name">Name</SectionLabel>
                    <input
                        id="project-name"
                        value={draft.name}
                        onChange={(event) => setDraft({ ...draft, name: event.target.value })}
                        className="-mx-1 rounded-md bg-transparent px-1 py-0.5 text-sm outline-none hover:bg-muted/40 focus-visible:ring-2 focus-visible:ring-ring/50"
                    />
                    <SectionLabel htmlFor="project-description" className="mt-2">
                        Description
                    </SectionLabel>
                    <Textarea
                        id="project-description"
                        value={draft.description}
                        onChange={(event) => setDraft({ ...draft, description: event.target.value })}
                        className="min-h-40 flex-1 resize-none border-0 bg-transparent px-1 py-0.5 text-sm leading-6 shadow-none hover:bg-muted/40 focus-visible:ring-2 dark:bg-transparent"
                    />
                </section>

                <section className="flex flex-col gap-1 rounded-xl bg-row p-3 [--surface:var(--row)]">
                    <SectionLabel>Details</SectionLabel>
                    <DetailRow label="Owner">
                        <PlayerName player={playerFromUser(draft.owner)} />
                        <PlayerPicker onSelect={(owner) => setDraft({ ...draft, owner })} excludeId={draft.owner.thorny_id}>
                            <Button variant="ghost" size="sm" className="ml-auto text-muted-foreground" aria-label="Change owner">
                                Change
                            </Button>
                        </PlayerPicker>
                    </DetailRow>
                    <DetailRow label="Status">
                        <SeamlessSelect
                            value={draft.status}
                            onValueChange={(status) => setDraft({ ...draft, status: status as StatusEnum })}
                            options={STATUS_OPTIONS}
                            className="h-7 font-normal"
                        />
                    </DetailRow>
                    <DetailRow label="Dimension">
                        <SeamlessSelect
                            value={draft.dimension}
                            onValueChange={(dimension) => setDraft({ ...draft, dimension })}
                            options={DIMENSION_OPTIONS}
                            className="h-7 font-normal"
                        />
                    </DetailRow>
                    <DetailRow label="Coordinates">
                        <CoordinateInput
                            size="sm"
                            value={draft.coordinates as [number, number, number]}
                            onChange={(coordinates) => setDraft({ ...draft, coordinates })}
                            addon={
                                <LocationMapPicker
                                    pointOnly
                                    size="sm"
                                    title="Move the project"
                                    hint="Click the block where the project is. It moves once you save."
                                    x={draft.coordinates[0]}
                                    z={draft.coordinates[2]}
                                    layer={dimensionLayer(draft.dimension)}
                                    onSelect={({ x, z }, layer) =>
                                        setDraft({ ...draft, coordinates: [x, draft.coordinates[1], z], dimension: layerDimension(layer) ?? draft.dimension })
                                    }
                                />
                            }
                        />
                    </DetailRow>
                    <DetailRow label="Map pin">
                        <Select
                            value={draft.pin_id == null ? NO_PIN : String(draft.pin_id)}
                            onValueChange={(value) => setDraft({ ...draft, pin_id: value === NO_PIN ? null : Number(value) })}
                        >
                            <SelectTrigger size="sm" className="w-56" aria-label="Map pin">
                                <SelectValue>{linkedPin?.name ?? (draft.pin_id == null ? "Not linked" : `Pin #${draft.pin_id}`)}</SelectValue>
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value={NO_PIN}>Not linked</SelectItem>
                                {(pins.data ?? []).map((pin) => (
                                    <SelectItem key={pin.id} value={String(pin.id)}>
                                        {pin.name}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </DetailRow>
                    <DetailRow label="Started">
                        <span className={cn("text-sm", !project.started_on && "text-muted-foreground")}>
                            {project.started_on ? formatDate(new Date(project.started_on), "MMM d, yyyy") : "Not started"}
                        </span>
                    </DetailRow>
                    <DetailRow label="Status since">
                        <span className="text-sm">
                            {formatDate(new Date(project.status_since), "MMM d, yyyy")}
                            <span className="text-muted-foreground"> · {projectStatusLabel(project.status)}</span>
                        </span>
                    </DetailRow>
                </section>
            </div>

            <div className="flex flex-wrap items-center gap-3 px-1 pt-1">
                <ComingSoonTooltip reason="Needs delete and restore in NexusCore.">
                    <Button variant="ghost" size="sm" disabled className="text-red-500">
                        <TrashIcon />
                        Delete project
                    </Button>
                </ComingSoonTooltip>
                <span className="text-xs text-muted-foreground">
                    {changeCount === 0 ? "No unsaved changes" : `${changeCount} unsaved ${changeCount === 1 ? "change" : "changes"}`}
                </span>
                <div className="ml-auto flex gap-2">
                    <DialogClose asChild>
                        <Button variant="ghost" size="sm">
                            Cancel
                        </Button>
                    </DialogClose>
                    <Button size="sm" disabled={!canSave || saving} onClick={save}>
                        {saving ? "Saving…" : "Save changes"}
                    </Button>
                </div>
            </div>
        </>
    );
}

function SectionLabel({ className, ...props }: React.ComponentProps<"label">) {
    return <label className={cn("text-[11px] leading-4 font-bold tracking-wider text-muted-foreground uppercase", className)} {...props} />;
}

function DetailRow({ label, children }: { label: string; children: React.ReactNode }) {
    return (
        <div className="grid min-h-10 grid-cols-[6.5rem_minmax(0,1fr)] items-center gap-2">
            <span className="text-sm text-muted-foreground">{label}</span>
            <div className="flex min-w-0 items-center gap-2">{children}</div>
        </div>
    );
}
