import { useState } from "react";
import { Link, useParams } from "@tanstack/react-router";
import { formatDate, formatDistanceToNowStrict } from "date-fns";
import { toast } from "sonner";
import {
    ClockCounterClockwiseIcon,
    ClockIcon,
    CopyIcon,
    DotsThreeIcon,
    HashIcon,
    PencilSimpleIcon,
    PlayIcon,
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
import { CopyButton } from "@/components/admin/copy-button.tsx";
import { PlayerName, playerFromUser } from "@/components/admin/player-row.tsx";
import { ProblemNote } from "@/components/admin/problem-note.tsx";
import { Tag } from "@/components/admin/tag.tsx";
import { ConfirmDialog } from "@/components/common/confirm-dialog.tsx";
import { QuestTypeTag } from "@/components/features/quests/quest-type-tag.tsx";
import { useQuestEditor } from "@/components/features/quests/editor/quest-editor-dialog.tsx";
import { useGetQuestV1GuildsMeQuestsQuestIdGet } from "@/api/nexuscore/quests/quests.ts";
import { useQuestActions } from "@/components/features/quests/hooks/use-quest-actions.ts";
import { getQuestLifecycle } from "@/components/features/quests/lib/quest-lifecycle.ts";
import { daysFromNow, getQuestFlags, pluralDays, type QuestFlagFix } from "@/components/features/quests/lib/quest-board.ts";
import { QUEST_EXTENSION_DAYS } from "@/components/features/quests/config/constants.ts";
import { copyText } from "@/lib/clipboard.ts";
import { cn } from "@/lib/utils.ts";
import type { QuestOut, QuestStatisticsOut } from "@/api/nexuscore/model";

const DAY_MS = 86_400_000;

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

/**
 * The quest's run as a strip, in the board timeline's language: from its first
 * day to its last, filled up to today, with a faint mark each week.
 */
function QuestRunStrip({ quest }: { quest: QuestOut }) {
    const lifecycle = getQuestLifecycle(quest);
    const start = new Date(quest.start_time);
    const end = new Date(quest.end_time);
    const span = Math.max(end.getTime() - start.getTime(), 1);
    const days = Math.max(1, Math.round(span / DAY_MS));
    const elapsed = Math.min(Math.max((Date.now() - start.getTime()) / span, 0), 1);
    const day = Math.min(Math.floor((Date.now() - start.getTime()) / DAY_MS) + 1, days);
    const weeks = Array.from({ length: Math.floor((days - 1) / 7) }, (_, index) => ((index + 1) * 7) / days);
    const sameYear = start.getFullYear() === end.getFullYear();

    const status =
        lifecycle === "active"
            ? `Day ${day} of ${days} · ${pluralDays(Math.max(daysFromNow(end), 1))} left`
            : lifecycle === "scheduled"
              ? `Opens in ${pluralDays(Math.max(daysFromNow(start), 1))} · runs ${pluralDays(days)}`
              : `Ran ${pluralDays(days)} · ended ${formatDistanceToNowStrict(end, { addSuffix: true })}`;

    return (
        <div data-slot="quest-run-strip" className="flex flex-col gap-2">
            <div className="flex items-baseline justify-between gap-3 text-xs tabular-nums">
                <span className="text-muted-foreground">{formatDate(start, sameYear ? "EEE, MMM d" : "EEE, MMM d, yyyy")}</span>
                <span className="text-center font-bold">{status}</span>
                <span className="text-right text-muted-foreground">{formatDate(end, "EEE, MMM d, yyyy")}</span>
            </div>
            <div
                role="img"
                aria-label={`${formatDate(start, "PPP")} to ${formatDate(end, "PPP")}. ${status}.`}
                className="relative h-1.5 rounded-full bg-track"
            >
                {lifecycle !== "scheduled" && (
                    <span
                        className={cn(
                            "absolute inset-y-0 left-0 rounded-full",
                            lifecycle === "active" ? "bg-foreground/85" : "bg-muted-foreground/50",
                        )}
                        style={{ width: `${elapsed * 100}%` }}
                    />
                )}
                {weeks.map((position) => (
                    <span
                        key={position}
                        aria-hidden="true"
                        className="absolute -inset-y-1 w-px -translate-x-1/2 rounded-full bg-foreground/20"
                        style={{ left: `${position * 100}%` }}
                    />
                ))}
                {lifecycle === "active" && (
                    <span
                        aria-hidden="true"
                        className="absolute -inset-y-1.5 w-0.5 -translate-x-1/2 rounded-full bg-foreground"
                        style={{ left: `${elapsed * 100}%` }}
                    />
                )}
            </div>
        </div>
    );
}

/** The quest's identity: what it is, who made it, when it runs, and anything that needs fixing. */
function QuestPageHeader({ quest, stats, onFix }: QuestPageHeaderProps) {
    const flags = getQuestFlags(quest, stats);
    const creator = quest.created_by ? playerFromUser(quest.created_by) : null;

    return (
        <AdminCard data-slot="quest-page-header" className="gap-4 p-4">
            <div className="flex items-start gap-3">
                <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                        <h1 className="text-2xl leading-tight font-bold text-balance">{quest.title}</h1>
                        <QuestStatusTag quest={quest} />
                        <QuestTypeTag type={quest.quest_type} />
                    </div>
                    <p className="max-w-[80ch] text-sm leading-relaxed text-muted-foreground">
                        {quest.description || "No description yet."}
                    </p>
                </div>
                <span className="inline-flex shrink-0 items-center gap-0.5 rounded-md bg-row py-0.5 pr-0.5 pl-2 font-mono text-xs text-muted-foreground">
                    #{quest.quest_id}
                    <CopyButton value={String(quest.quest_id)} label="Quest ID" className="size-5" />
                </span>
            </div>

            <QuestRunStrip quest={quest} />

            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-muted-foreground">
                {creator && quest.created_by && (
                    <span className="inline-flex items-center gap-2">
                        Created by
                        <Link
                            to="/admin/players/$thornyId"
                            params={{ thornyId: String(quest.created_by.thorny_id) }}
                            className="rounded-md text-foreground underline-offset-4 hover:underline"
                        >
                            <PlayerName player={creator} size={24} />
                        </Link>
                    </span>
                )}
                {quest.last_edited_at && <span>Edited {formatDate(new Date(quest.last_edited_at), "MMM d, yyyy")}</span>}
            </div>

            {flags.length > 0 && (
                <div className="flex flex-wrap gap-2">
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
                        onClick={async () => {
                            if (await copyText(`${quest.quest_id}`, "the quest ID")) toast.success("Quest ID copied");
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

export { QuestPageActions, QuestPageHeader };
