import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { formatDate } from "date-fns";
import {
    ArrowsOutSimpleIcon,
    CaretUpIcon,
    CastleTurretIcon,
    FlagBannerIcon,
    FlagCheckeredIcon,
    HammerIcon,
    HandshakeIcon,
    HourglassMediumIcon,
    MapPinIcon,
} from "@phosphor-icons/react";

import type { PageOut, ProjectOut, StatusEnum } from "@/api/nexuscore/model";
import { CopyButton } from "@/components/admin/copy-button.tsx";
import { PlayerHead } from "@/components/admin/player-head.tsx";
import { playerFromUser } from "@/components/admin/player-row.tsx";
import { projectStatusTone, toneFill, toneText, toneTint } from "@/components/admin/tone.ts";
import { MapPicture, voidColour } from "@/components/features/map/controls/map-picture.tsx";
import { CardCover } from "@/components/features/wiki/article-card.tsx";
import { WikiBottomSheet } from "@/components/features/wiki/bottom-sheet.tsx";
import { wikiCatalogueQuery } from "@/components/features/wiki/lib/catalogue.ts";
import { alsoLeads, characterLine, projectProgress } from "@/components/features/wiki/lib/project-facts.ts";
import { WikiArticleTags } from "@/components/features/wiki/page/article-tags.tsx";
import { LastEdit } from "@/components/features/wiki/page/last-edit.tsx";
import { Sheet, SheetTrigger } from "@/components/ui/sheet.tsx";
import { dimensionLayer } from "@/lib/dimensions.ts";
import { mapLink } from "@/lib/map-link.ts";
import { formatCoordinates, projectStatusLabel } from "@/lib/projects.ts";
import { cn } from "@/lib/utils.ts";

/** One block is one pixel, so there's about a village of land around it. */
const MAP_PICTURE_ZOOM = 6;
/** As wide as the picture gets: the sheet of a tablet. */
const MAP_PICTURE_SIZE = { width: 1024, height: 200 };
const SHOWN_PROJECTS = 3;

const STATUS_ICON: Record<StatusEnum, React.ElementType> = {
    pending: HourglassMediumIcon,
    ongoing: HammerIcon,
    completed: FlagCheckeredIcon,
    abandoned: FlagBannerIcon,
};

const PIN: Record<StatusEnum, string> = {
    pending: "/map/pins/project.png",
    ongoing: "/map/pins/project.png",
    completed: "/map/pins/completed.png",
    abandoned: "/map/pins/abandoned.png",
};

interface PanelProps {
    /** A project's page. */
    article: PageOut & { project: ProjectOut };
}

/** The land around the project, with its pin and name in the middle. */
function ProjectLand({ project, className }: { project: ProjectOut; className?: string }) {
    const layer = dimensionLayer(project.dimension);
    const [x, , z] = project.coordinates;

    return (
        <span className={cn("relative block overflow-hidden", voidColour(layer), className)}>
            <MapPicture layer={layer} center={[x, z]} zoom={MAP_PICTURE_ZOOM} {...MAP_PICTURE_SIZE} />
            {/* Pins point with their bottom left corner, as on the map */}
            <img src={PIN[project.status]} alt="" className="absolute bottom-1/2 left-1/2 h-[33px] w-auto max-w-none [image-rendering:pixelated]" />
            <span className="absolute top-1/2 left-1/2 mt-1.5 max-w-[85%] -translate-x-1/2 truncate rounded-sm bg-zinc-50 px-1.5 py-0.5 text-xs text-zinc-950 shadow-sm">
                {project.name}
            </span>
        </span>
    );
}

function Place({ project }: { project: ProjectOut }) {
    return (
        <div>
            <a
                href={mapLink(project.coordinates, project.dimension)}
                target="_blank"
                rel="noreferrer"
                aria-label={`Open the map at ${project.name}`}
                className="group relative block outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
            >
                <ProjectLand project={project} className="h-44" />
                <span className="absolute top-3 right-3 flex h-8 items-center gap-2 rounded-md bg-zinc-950/85 px-3 text-[13px] text-white transition-colors group-hover:bg-zinc-800">
                    <ArrowsOutSimpleIcon className="size-3.5" />
                    Open the map
                </span>
            </a>
            <div className="flex items-center gap-2.5 px-4 py-2.5">
                <MapPinIcon weight="duotone" className="size-4.5 shrink-0 text-muted-foreground" />
                <span className="font-mono text-sm tabular-nums">{formatCoordinates(project.coordinates)}</span>
                <CopyButton
                    value={project.coordinates.map((value) => Math.round(value)).join(" ")}
                    label="Coordinates"
                    className="-mr-2 ml-auto size-8 max-lg:-mr-3 max-lg:size-10"
                />
            </div>
        </div>
    );
}

function Progress({ project }: { project: ProjectOut }) {
    const { title, start, end } = projectProgress(project, new Date());
    const tone = projectStatusTone(project.status);
    const Icon = STATUS_ICON[project.status];
    const day = (date: Date) => formatDate(date, "d MMM, y");

    return (
        <div className="p-4">
            <div className="flex items-center gap-3">
                <span className={cn("grid size-10 shrink-0 place-items-center rounded-lg", toneTint[tone])}>
                    <Icon weight="duotone" className="size-5" />
                </span>
                <p className="min-w-0 text-[15px] leading-snug">
                    {title}
                    <span className={cn("block text-[13px]", toneText[tone])}>{projectStatusLabel(project.status)}</span>
                </p>
            </div>
            {/* From the first dot to the last; an open one is still going on */}
            {end !== undefined && (
                <div aria-hidden className={cn("mt-4 flex items-center", toneText[tone])}>
                    <span className={cn("size-2 rounded-full", toneFill[tone])} />
                    <span className={cn("h-0.5 flex-1 opacity-60", toneFill[tone])} />
                    <span className={cn("size-2 rounded-full", end ? toneFill[tone] : "ring-[1.5px] ring-current ring-inset")} />
                </div>
            )}
            <div className={cn("flex justify-between gap-3 text-[13px] text-muted-foreground", end === undefined ? "mt-3" : "mt-2")}>
                <span>
                    {start.label} <span className="block text-foreground/85">{day(start.date)}</span>
                </span>
                {end !== undefined && (
                    <span className="text-right">
                        {end ? end.label : "Still going"} <span className="block text-foreground/85">{end ? day(end.date) : "Today"}</span>
                    </span>
                )}
            </div>
        </div>
    );
}

function Lead({ article }: PanelProps) {
    const { owner, status } = article.project;
    const [showsAll, setShowsAll] = useState(false);
    const { data: everything } = useQuery(wikiCatalogueQuery());
    const player = playerFromUser(owner);
    const character = characterLine(owner.profile);
    const others = alsoLeads<PageOut>(article, everything ?? []);
    const hidden = others.length - SHOWN_PROJECTS;

    return (
        <div className="p-4">
            <div className="flex items-center gap-3">
                <PlayerHead xuid={player.xuid} name={player.name} size={56} patron={player.patron} />
                <p className="min-w-0 leading-snug">
                    <span className="block text-[13px] text-muted-foreground">{status === "abandoned" ? "Last led by" : "Led by"}</span>
                    <span className="block truncate text-base">{player.name}</span>
                    {character && <span className="block text-[13px] text-muted-foreground">{character}</span>}
                </p>
            </div>
            {others.length > 0 && (
                <div className="mt-4">
                    <h3 className="mb-1 text-[13px] font-normal text-muted-foreground">Also leads</h3>
                    <ul className="-mx-2">
                        {(showsAll ? others : others.slice(0, SHOWN_PROJECTS)).map((other) => (
                            <li key={other.slug}>
                                <Link
                                    to="/wiki/$slug"
                                    params={{ slug: other.slug }}
                                    className="group flex items-center gap-3 rounded-md px-2 py-1.5 text-sm outline-none transition-colors hover:bg-row focus-visible:ring-2 focus-visible:ring-ring max-lg:py-2"
                                >
                                    <span className="relative h-7 w-10 shrink-0 overflow-hidden rounded-sm bg-muted">
                                        <CardCover article={other} />
                                    </span>
                                    <span className="truncate">{other.title}</span>
                                </Link>
                            </li>
                        ))}
                    </ul>
                    {hidden > 0 && !showsAll && (
                        <button
                            type="button"
                            onClick={() => setShowsAll(true)}
                            className="mt-1 cursor-pointer rounded-sm py-1 text-[13px] text-muted-foreground outline-none transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring max-lg:py-2.5"
                        >
                            Show {hidden} more
                        </button>
                    )}
                </div>
            )}
        </div>
    );
}

/** How to get involved, while there is something to do and someone to ask. */
function Invitation({ project }: { project: ProjectOut }) {
    const isAvailable = project.status === "abandoned";
    if (!isAvailable && !(project.status === "ongoing" && project.owner.active)) return null;

    return (
        <p className="flex items-start gap-3 p-4 text-sm leading-snug">
            <HandshakeIcon weight="duotone" className="size-5 shrink-0 text-emerald-600 dark:text-emerald-400" />
            {isAvailable
                ? "This project is up for grabs. Want to lead it? Say so on Discord."
                : `Like building? Offer ${playerFromUser(project.owner).name} a hand on Discord.`}
        </p>
    );
}

/** Everything about a project beside its story: where it is, how far along, who leads it and how to help. */
function ProjectPanel({ article }: PanelProps) {
    const { project } = article;

    return (
        <section data-slot="project-panel" aria-label="About this project" className="overflow-hidden rounded-xl border bg-card *:not-first:border-t">
            <Place project={project} />
            <Progress project={project} />
            <Lead article={article} />
            <Invitation project={project} />
            <div className="flex flex-col gap-3 p-4 empty:hidden">
                <LastEdit article={article} />
                {/* Below `lg` they are under the text */}
                <WikiArticleTags tags={article.tags} className="max-lg:hidden" />
            </div>
        </section>
    );
}

/** The same on phones and tablets: a strip of the map above the story, that opens the panel from the bottom. */
function ProjectPeek({ article, className }: PanelProps & { className?: string }) {
    const { project } = article;

    return (
        <Sheet>
            <SheetTrigger
                className={cn(
                    "block w-full cursor-pointer overflow-hidden rounded-xl border bg-card text-left outline-none transition-[scale] active:scale-[0.99] focus-visible:ring-2 focus-visible:ring-ring",
                    className,
                )}
            >
                <ProjectLand project={project} className="h-24" />
                <span className="flex h-12 items-center gap-2.5 border-t px-4 text-sm">
                    <CastleTurretIcon className="size-4.5 text-muted-foreground" />
                    About this project
                    <CaretUpIcon className="ml-auto size-4 text-muted-foreground" />
                </span>
            </SheetTrigger>
            <WikiBottomSheet title="About this project">
                <div className="overflow-y-auto px-4 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
                    <ProjectPanel article={article} />
                </div>
            </WikiBottomSheet>
        </Sheet>
    );
}

export { ProjectPanel, ProjectPeek };
