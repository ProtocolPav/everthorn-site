import { useState } from "react";
import { useParams } from "@tanstack/react-router";
import { formatDate } from "date-fns";
import { toast } from "sonner";
import {
    ClockCounterClockwiseIcon,
    ClockIcon,
    CopyIcon,
    DotsThreeIcon,
    HashIcon,
    PencilSimpleIcon,
    PlayIcon,
    ScrollIcon,
    StopCircleIcon,
} from "@phosphor-icons/react";
import { Button } from "@/components/ui/button.tsx";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu.tsx";
import { AdminCard } from "@/components/admin/card.tsx";
import { IconTile } from "@/components/admin/item-row.tsx";
import { ProblemNote } from "@/components/admin/problem-note.tsx";
import { Tag } from "@/components/admin/tag.tsx";
import { questTypeTone } from "@/components/admin/tone.ts";
import { ConfirmDialog } from "@/components/common/confirm-dialog.tsx";
import { QuestTypeTag } from "@/components/features/quests/quest-type-tag.tsx";
import { useQuestEditor } from "@/components/features/quests/editor/quest-editor-dialog.tsx";
import { useGetQuestV1GuildsMeQuestsQuestIdGet } from "@/api/nexuscore/quests/quests.ts";
import { useQuestActions } from "@/hooks/use-quest-actions.ts";
import { getQuestLifecycle } from "@/lib/quest-lifecycle.ts";
import { daysFromNow, getQuestFlags, pluralDays, type QuestFlagFix } from "@/lib/quest-board.ts";
import { QUEST_EXTENSION_DAYS } from "@/config/quests/constants.ts";
import type { QuestOut, QuestStatisticsOut } from "@/api/nexuscore/model";

/** Where the quest is in its life, as a tag: green while it runs, grey before and after. */
function QuestStatusTag({ quest }: { quest: QuestOut }) {
    const lifecycle = getQuestLifecycle(quest);
    const end = new Date(quest.end_time);
    if (lifecycle === "active") {
        const days = Math.max(daysFromNow(end), 1);
        return (
            <Tag tone={days <= 3 ? "red" : "green"} dot>
                Live · {pluralDays(days)} left
            </Tag>
        );
    }
    if (lifecycle === "scheduled") return <Tag dot>Opens {formatDate(new Date(quest.start_time), "MMM d")}</Tag>;
    return <Tag>Ended {formatDate(end, "MMM d")}</Tag>;
}

interface QuestPageHeaderProps {
    quest: QuestOut;
    stats?: QuestStatisticsOut;
    onFix: (fix: QuestFlagFix) => void;
}

/** The quest's identity: what it is, when it runs, who made it, and anything that needs fixing. */
function QuestPageHeader({ quest, stats, onFix }: QuestPageHeaderProps) {
    const start = new Date(quest.start_time);
    const end = new Date(quest.end_time);
    const days = Math.round((end.getTime() - start.getTime()) / 86_400_000);
    const flags = getQuestFlags(quest, stats);

    return (
        <AdminCard data-slot="quest-page-header" className="flex-row items-start gap-4 p-4">
            <IconTile tone={questTypeTone(quest.quest_type)} className="size-14 rounded-xl [&_svg]:size-6">
                <ScrollIcon />
            </IconTile>
            <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                    <h1 className="text-2xl leading-tight font-bold text-balance">{quest.title}</h1>
                    <QuestStatusTag quest={quest} />
                    <QuestTypeTag type={quest.quest_type} />
                </div>
                <p className="text-sm text-muted-foreground">
                    {formatDate(start, "MMM d")} – {formatDate(end, "MMM d, yyyy")} · {pluralDays(days)} · #{quest.quest_id}
                    {quest.created_by?.username && (
                        <>
                            {" "}
                            · by <span className="text-foreground">{quest.created_by.username}</span>
                        </>
                    )}
                </p>
                <p className="max-w-[80ch] text-sm leading-relaxed text-muted-foreground">
                    {quest.description || "No description yet."}
                </p>
                {flags.length > 0 && (
                    <div className="mt-1 flex flex-wrap gap-2">
                        {flags.map((flag) => (
                            <ProblemNote
                                key={flag.text}
                                tone={flag.kind === "bad" ? "red" : "amber"}
                                problem={flag.text}
                                fix={flag.fixLabel}
                                onFix={() => onFix(flag.fix)}
                            />
                        ))}
                    </div>
                )}
            </div>
        </AdminCard>
    );
}

/**
 * The quest page's actions in the top bar: the one that fits where the quest
 * is in its life, Edit, and the rest in a menu. Reads the quest from the
 * shared query cache.
 */
function QuestPageActions() {
    const { id } = useParams({ strict: false }) as { id?: string };
    const { data: quest } = useGetQuestV1GuildsMeQuestsQuestIdGet(Number(id), { query: { enabled: Boolean(id) } });
    if (!quest) return null;
    return <QuestActionButtons quest={quest} />;
}

function QuestActionButtons({ quest }: { quest: QuestOut }) {
    const { openEditor } = useQuestEditor();
    const { extend, expireNow, startNow, resume } = useQuestActions(quest);
    const [confirm, setConfirm] = useState<"end" | "start" | null>(null);
    const lifecycle = getQuestLifecycle(quest);
    const start = new Date(quest.start_time);

    function rerun() {
        openEditor({ kind: "duplicate", sourceId: quest.quest_id }, { title: `Copy of ${quest.title}` });
    }

    return (
        <>
            {lifecycle === "active" && (
                <Button size="sm" variant="outline" onClick={extend} aria-label={`Extend ${QUEST_EXTENSION_DAYS} days`}>
                    <ClockIcon />
                    <span className="max-sm:hidden">Extend {QUEST_EXTENSION_DAYS} days</span>
                </Button>
            )}
            {lifecycle === "scheduled" && (
                <Button size="sm" variant="outline" onClick={() => setConfirm("start")}>
                    <PlayIcon />
                    <span className="max-sm:hidden">Start now…</span>
                </Button>
            )}
            {lifecycle === "expired" && (
                <Button size="sm" variant="outline" onClick={rerun}>
                    <CopyIcon />
                    <span className="max-sm:hidden">Rerun</span>
                </Button>
            )}
            <Button size="sm" onClick={() => openEditor({ kind: "edit", questId: quest.quest_id })}>
                <PencilSimpleIcon />
                Edit
            </Button>
            <DropdownMenu>
                <DropdownMenuTrigger asChild>
                    <Button size="icon-sm" variant="outline" aria-label="More actions">
                        <DotsThreeIcon weight="bold" />
                    </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-52">
                    {lifecycle === "expired" ? (
                        <DropdownMenuItem onClick={resume}>
                            <ClockCounterClockwiseIcon /> Run {QUEST_EXTENSION_DAYS} more days
                        </DropdownMenuItem>
                    ) : (
                        <DropdownMenuItem onClick={rerun}>
                            <CopyIcon /> {lifecycle === "active" ? "Rerun as new quest" : "Copy as new quest"}
                        </DropdownMenuItem>
                    )}
                    <DropdownMenuItem
                        onClick={() => {
                            void navigator.clipboard.writeText(`${quest.quest_id}`);
                            toast.success("Quest ID copied");
                        }}
                    >
                        <HashIcon /> Copy quest ID
                    </DropdownMenuItem>
                    {lifecycle === "active" && (
                        <>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem variant="destructive" onClick={() => setConfirm("end")}>
                                <StopCircleIcon /> End now…
                            </DropdownMenuItem>
                        </>
                    )}
                </DropdownMenuContent>
            </DropdownMenu>

            <ConfirmDialog
                open={confirm === "end"}
                onOpenChange={(open) => !open && setConfirm(null)}
                title={`End ${quest.title} now?`}
                description="Players still on it keep their progress but can no longer finish. You can reopen it later."
                confirmLabel="End quest"
                destructive
                onConfirm={expireNow}
            />
            <ConfirmDialog
                open={confirm === "start"}
                onOpenChange={(open) => !open && setConfirm(null)}
                title={`Start ${quest.title} now?`}
                description={`Players can accept it straight away instead of on ${formatDate(start, "MMM d")}.`}
                confirmLabel="Start now"
                onConfirm={startNow}
            />
        </>
    );
}

export { QuestPageActions, QuestPageHeader, QuestStatusTag };
