import { useState } from "react";
import { formatDate } from "date-fns";
import { toast } from "sonner";
import {
    ArrowCounterClockwiseIcon,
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
import { ConfirmDialog } from "@/components/common/confirm-dialog.tsx";
import { QuestTypeBadge } from "@/components/features/quests/quest-type-badge.tsx";
import { useQuestEditor } from "@/components/features/quests/editor/quest-editor-dialog.tsx";
import { useQuestActions } from "@/hooks/use-quest-actions.ts";
import { getQuestLifecycle } from "@/lib/quest-lifecycle.ts";
import { daysFromNow, pluralDays } from "@/lib/quest-board.ts";
import { QUEST_EXTENSION_DAYS } from "@/config/quests/constants.ts";
import { cn } from "@/lib/utils.ts";
import type { QuestOut } from "@/api/nexuscore/model";

const statusStyles = {
    active: { pill: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300", dot: "bg-emerald-500" },
    scheduled: { pill: "bg-amber-500/10 text-amber-800 dark:text-amber-300", dot: "bg-amber-500" },
    expired: { pill: "bg-muted text-muted-foreground", dot: "bg-muted-foreground/60" },
} as const;

/** The quest's identity and the actions that make sense for where it is in its life. */
function QuestPageHeader({ quest }: { quest: QuestOut }) {
    const { openEditor } = useQuestEditor();
    const { extend, expireNow, startNow, resume } = useQuestActions(quest);
    const [confirm, setConfirm] = useState<"end" | "start" | null>(null);

    const lifecycle = getQuestLifecycle(quest);
    const start = new Date(quest.start_time);
    const end = new Date(quest.end_time);

    const status =
        lifecycle === "active"
            ? `Live, ${pluralDays(Math.max(daysFromNow(end), 1))} left`
            : lifecycle === "scheduled"
                ? `Opens ${formatDate(start, "MMM d")}`
                : `Ended ${formatDate(end, "MMM d")}`;

    function rerun() {
        openEditor({ kind: "duplicate", sourceId: quest.quest_id }, { title: `Copy of ${quest.title}` });
    }

    return (
        <header data-slot="quest-page-header" className="flex flex-col gap-2.5">
            <div className="flex flex-wrap items-start justify-between gap-4">
                <h1 className="font-almendra text-3xl leading-tight text-balance md:text-4xl">{quest.title}</h1>
                <div className="flex items-center gap-1.5">
                    <Button size="sm" onClick={() => openEditor({ kind: "edit", questId: quest.quest_id })}>
                        <PencilSimpleIcon />
                        Edit
                    </Button>
                    {lifecycle === "active" && (
                        <Button size="sm" variant="outline" onClick={extend}>
                            <ClockIcon />
                            Extend {QUEST_EXTENSION_DAYS} days
                        </Button>
                    )}
                    {lifecycle === "scheduled" && (
                        <Button size="sm" variant="outline" onClick={() => setConfirm("start")}>
                            <PlayIcon />
                            Start now…
                        </Button>
                    )}
                    {lifecycle === "expired" && (
                        <Button size="sm" variant="outline" onClick={rerun}>
                            <CopyIcon />
                            Rerun
                        </Button>
                    )}
                    <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                            <Button size="icon-sm" variant="outline" aria-label="More actions">
                                <DotsThreeIcon weight="bold" />
                            </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-52">
                            {lifecycle === "expired" ? (
                                <DropdownMenuItem onClick={resume}>
                                    <ArrowCounterClockwiseIcon /> Reopen for {QUEST_EXTENSION_DAYS} days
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
                </div>
            </div>

            <div className="flex flex-wrap items-center gap-x-3.5 gap-y-2 text-sm">
                <span className={cn("inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold", statusStyles[lifecycle].pill)}>
                    <span className={cn("size-1.5 rounded-full", statusStyles[lifecycle].dot)} aria-hidden="true" />
                    {status}
                </span>
                <QuestTypeBadge short type={quest.quest_type} className="shadow-none" />
                <span className="text-muted-foreground">
                    {formatDate(start, "MMM d")} to {formatDate(end, "MMM d, yyyy")}
                </span>
                {quest.tags.length > 0 && <span className="text-muted-foreground">{quest.tags.join(", ")}</span>}
                <span className="text-muted-foreground">#{quest.quest_id}</span>
            </div>

            <p className="max-w-[72ch] text-sm leading-relaxed text-muted-foreground">
                {quest.description || "No description yet."}
            </p>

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
        </header>
    );
}

export { QuestPageHeader };
