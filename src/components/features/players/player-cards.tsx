import { useMemo } from "react";
import { Link } from "@tanstack/react-router";
import { BuildingsIcon, ScrollIcon } from "@phosphor-icons/react";
import { useQueries } from "@tanstack/react-query";
import { formatDate } from "date-fns";

import type { OnlineMember, QuestProgressOut, UserOut } from "@/api/nexuscore/model";
import { useListProjectsV1GuildsMeProjectsGet } from "@/api/nexuscore/projects/projects.ts";
import {
    getGetQuestV1GuildsMeQuestsQuestIdGetQueryOptions,
    useListQuestProgressV1GuildsMeQuestsProgressUserThornyIdGet,
} from "@/api/nexuscore/quests/quests.ts";
import { useLiveDuration } from "@/hooks/use-live-duration.ts";
import { projectStatusLabel } from "@/lib/projects.ts";
import { Progress } from "@/components/ui/progress.tsx";
import { AdminCard, AdminCardHeader } from "@/components/admin/card.tsx";
import { ComingSoonBanner } from "@/components/admin/coming-soon.tsx";
import { EmptyState } from "@/components/admin/empty-state.tsx";
import { DateTile, IconTile, ItemRow } from "@/components/admin/item-row.tsx";
import { Tag } from "@/components/admin/tag.tsx";
import { projectStatusTone, questTypeTone, toneProgress } from "@/components/admin/tone.ts";
import { OpenProjectLink, projectLinkClass } from "@/components/features/projects/project-parts.tsx";

const DIMENSION: Record<string, string> = {
    "minecraft:overworld": "Overworld",
    "minecraft:the_nether": "Nether",
    "minecraft:the_end": "The End",
};
const dimensionName = (id: string | null | undefined) => (id ? (DIMENSION[id] ?? id) : "Overworld");

/**
 * The session in progress, from the online list. Past sessions wait on
 * request 04: the session list can't be filtered by player yet.
 */
export function PlayerSessionsCard({ online, className }: { online: OnlineMember | undefined; className?: string }) {
    return (
        <AdminCard className={className}>
            <AdminCardHeader title="Recent Sessions" description={online ? "In a session now" : "Not on the server"} />
            {online && <CurrentSession online={online} />}
            <ComingSoonBanner
                title="Past sessions"
                description="Needs sessions filtered by player."
                request="#04-sessions-for-one-player"
            />
        </AdminCard>
    );
}

function CurrentSession({ online }: { online: OnlineMember }) {
    const start = new Date(online.session);
    const live = useLiveDuration(online.session, true);
    return (
        <ItemRow
            live
            leading={<DateTile date={start} className="bg-green-500/10 text-green-500 [&>span:first-child]:text-green-500" />}
            title={`Since ${formatDate(start, "HH:mm")}`}
            meta={`In a session now · ${dimensionName(online.dimension)}`}
            value={live}
            valueMeta={<span className="text-green-500">Online</span>}
        />
    );
}

const TYPE_LABEL: Record<string, string> = { story: "Story", weekly: "Weekly", side: "Side", minor: "Minor", daily: "Daily" };
const ORDER: Record<string, number> = { active: 0, pending: 1, completed: 2, failed: 3, abandoned: 4 };

/** Their quests: active first, then the latest finished, failed or dropped. */
export function PlayerQuestsCard({ thornyId, className }: { thornyId: number; className?: string }) {
    const { data: progress, isPending } = useListQuestProgressV1GuildsMeQuestsProgressUserThornyIdGet(thornyId);
    const shown = useMemo(
        () =>
            [...(progress ?? [])]
                .sort(
                    (a, b) =>
                        (ORDER[a.status] ?? 9) - (ORDER[b.status] ?? 9) ||
                        new Date(b.end_time ?? b.accept_time).getTime() - new Date(a.end_time ?? a.accept_time).getTime(),
                )
                .slice(0, 4),
        [progress],
    );
    const quests = useQueries({ queries: shown.map((entry) => getGetQuestV1GuildsMeQuestsQuestIdGetQueryOptions(entry.quest_id)) });
    const count = (status: string) => (progress ?? []).filter((entry) => entry.status === status).length;

    return (
        <AdminCard className={className}>
            <AdminCardHeader
                title="Quests"
                description={`${count("active")} active · ${count("completed")} completed · ${count("failed")} failed`}
            />
            {shown.length === 0 && !isPending ? (
                <EmptyState icon={<ScrollIcon />} title="No quests yet" />
            ) : (
                shown.map((entry, index) => <QuestRow key={entry.progress_id} entry={entry} quest={quests[index]?.data} />)
            )}
        </AdminCard>
    );
}

function QuestRow({ entry, quest }: { entry: QuestProgressOut; quest?: { quest_id: number; title: string; quest_type: string } }) {
    const tone = questTypeTone(quest?.quest_type);
    const done = entry.objectives.filter((objective) => objective.status === "completed").length;
    const total = entry.objectives.length;
    const ended = entry.end_time ? formatDate(new Date(entry.end_time), "MMM d") : null;
    const meta =
        entry.status === "completed"
            ? `Completed ${ended ?? ""}`
            : entry.status === "failed"
              ? `Failed ${ended ?? ""}`
              : entry.status === "abandoned"
                ? `Dropped ${ended ?? ""}`
                : undefined;

    const row = (
        <ItemRow
            leading={
                <IconTile tone={tone}>
                    <ScrollIcon weight="fill" />
                </IconTile>
            }
            title={quest?.title ?? `Quest ${entry.quest_id}`}
            badge={quest && <Tag tone={tone}>{TYPE_LABEL[quest.quest_type] ?? quest.quest_type}</Tag>}
            meta={meta}
            value={
                entry.status === "active" || entry.status === "pending" ? (
                    `${done} / ${total}`
                ) : (
                    <Tag tone={entry.status === "completed" ? "green" : entry.status === "failed" ? "red" : "grey"}>
                        {{ completed: "Done", failed: "Failed", abandoned: "Dropped" }[entry.status as string] ?? entry.status}
                    </Tag>
                )
            }
            valueMeta={entry.status === "active" || entry.status === "pending" ? "objectives" : undefined}
            className="transition-colors hover:bg-row-live"
        >
            {(entry.status === "active" || entry.status === "pending") && (
                <Progress value={total ? (done / total) * 100 : 0} aria-hidden className={`mt-1.5 h-1 bg-muted ${toneProgress[tone]}`} />
            )}
        </ItemRow>
    );

    return (
        <Link
            to="/admin/quests/$id/users/$thornyId"
            params={{ id: String(entry.quest_id), thornyId: String(entry.thorny_id) }}
            className="rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
        >
            {row}
        </Link>
    );
}

/** The projects they own, newest change first. */
export function PlayerProjectsCard({ user, className }: { user: UserOut; className?: string }) {
    const { data: projects, isPending } = useListProjectsV1GuildsMeProjectsGet();
    const owned = useMemo(
        () =>
            (projects ?? [])
                .filter((project) => project.owner?.thorny_id === user.thorny_id)
                .sort((a, b) => new Date(b.status_since).getTime() - new Date(a.status_since).getTime()),
        [projects, user.thorny_id],
    );

    return (
        <AdminCard className={className}>
            <AdminCardHeader title="Projects" description={`Owns ${owned.length}`} />
            {owned.length === 0 && !isPending ? (
                <EmptyState icon={<BuildingsIcon />} title="No projects yet" description="Projects this player owns will be listed here." />
            ) : (
                owned.slice(0, 4).map((project) => (
                    <OpenProjectLink key={project.project_id} project={project} className={projectLinkClass}>
                        <ItemRow
                            className="transition-colors hover:bg-row-live"
                            leading={
                                <IconTile>
                                    <BuildingsIcon />
                                </IconTile>
                            }
                            title={project.name}
                            meta={`${dimensionName(project.dimension)} · since ${formatDate(new Date(project.status_since), "MMM yyyy")}`}
                            value={<Tag tone={projectStatusTone(project.status)}>{projectStatusLabel(project.status)}</Tag>}
                        />
                    </OpenProjectLink>
                ))
            )}
        </AdminCard>
    );
}
