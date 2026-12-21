import { useMemo } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowRightIcon, ScrollIcon } from "@phosphor-icons/react";
import { useQueries } from "@tanstack/react-query";

import type { QuestStatisticsOut } from "@/api/nexuscore/model";
import {
    getGetQuestStatisticsV1GuildsMeQuestsQuestIdStatisticsGetQueryOptions,
    useListQuestsV1GuildsMeQuestsGet,
} from "@/api/nexuscore/quests/quests.ts";
import { REGULAR_QUEST_LIST_PARAMS } from "@/components/features/quests/config/constants.ts";
import { getRotationQuests } from "@/components/features/quests/lib/quest-board.ts";
import { formatCountdown, getQuestLifecycle } from "@/components/features/quests/lib/quest-lifecycle.ts";
import { Button } from "@/components/ui/button.tsx";
import { Progress } from "@/components/ui/progress.tsx";
import { AdminCard, AdminCardHeader } from "@/components/admin/card.tsx";
import { EmptyState } from "@/components/admin/empty-state.tsx";
import { IconTile, ItemRow } from "@/components/admin/item-row.tsx";
import { Tag } from "@/components/admin/tag.tsx";
import { questTypeTone, toneProgress } from "@/components/admin/tone.ts";

const TYPE_LABEL: Record<string, string> = { story: "Story", weekly: "Weekly", side: "Side", minor: "Minor", daily: "Daily" };

/**
 * The quests running right now, with how many of the players who took each
 * one have finished it. Uses the quest board's queries, so it shares their
 * cache.
 */
export function ActiveQuestsCard({ className }: { className?: string }) {
    const { data: quests, isPending } = useListQuestsV1GuildsMeQuestsGet(REGULAR_QUEST_LIST_PARAMS);
    const live = useMemo(
        () =>
            getRotationQuests(quests ?? [])
                .filter((quest) => getQuestLifecycle(quest) === "active")
                .sort((a, b) => new Date(a.end_time).getTime() - new Date(b.end_time).getTime()),
        [quests],
    );
    const stats = useQueries({
        queries: live.map((quest) => getGetQuestStatisticsV1GuildsMeQuestsQuestIdStatisticsGetQueryOptions(quest.quest_id)),
    });
    const statsById = new Map(
        stats.map((result) => result.data).filter((data): data is QuestStatisticsOut => Boolean(data)).map((data) => [data.quest_id, data]),
    );
    const players = [...statsById.values()].reduce((sum, stat) => sum + stat.total_accepts, 0);

    return (
        <AdminCard className={className}>
            <AdminCardHeader
                title="Active Quests"
                description={isPending ? "Loading…" : `${live.length} running · ${players} ${players === 1 ? "player" : "players"} on them`}
                action={
                    <Button variant="ghost" size="sm" asChild className="text-muted-foreground">
                        <Link to="/admin/quests">
                            View all <ArrowRightIcon />
                        </Link>
                    </Button>
                }
            />
            {live.length === 0 && !isPending ? (
                <EmptyState icon={<ScrollIcon />} title="No quests running" description="Schedule one from the quest board." />
            ) : (
                live.map((quest) => {
                    const tone = questTypeTone(quest.quest_type);
                    const stat = statsById.get(quest.quest_id);
                    const accepted = stat?.total_accepts ?? 0;
                    const finished = stat?.total_completed ?? 0;
                    return (
                        <Link
                            key={quest.quest_id}
                            to="/admin/quests/$id"
                            params={{ id: String(quest.quest_id) }}
                            className="rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
                        >
                        <ItemRow
                            leading={
                                <IconTile tone={tone}>
                                    <ScrollIcon weight="fill" />
                                </IconTile>
                            }
                            title={quest.title}
                            badge={<Tag tone={tone}>{TYPE_LABEL[quest.quest_type] ?? quest.quest_type}</Tag>}
                            value={
                                <>
                                    {finished}
                                    <span className="text-muted-foreground"> / {accepted}</span>
                                </>
                            }
                            valueMeta={formatCountdown(quest)}
                            className="transition-colors hover:bg-row-live"
                        >
                            <Progress
                                value={accepted ? (finished / accepted) * 100 : 0}
                                aria-label={`${finished} of ${accepted} finished`}
                                className={`mt-1.5 h-1 bg-track ${toneProgress[tone]}`}
                            />
                        </ItemRow>
                        </Link>
                    );
                })
            )}
        </AdminCard>
    );
}
