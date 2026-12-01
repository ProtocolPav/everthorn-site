import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowsClockwiseIcon, CopyIcon, DotsThreeVerticalIcon, StackIcon } from "@phosphor-icons/react";
import { Button } from "@/components/ui/button.tsx";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu.tsx";
import { RerollDailyDialog } from "@/components/features/quests/daily/reroll-daily-dialog.tsx";
import { useQuestEditor } from "@/components/features/quests/editor/quest-editor-dialog.tsx";
import { isDailyEdited } from "@/lib/daily-quests.ts";
import type { DailyQuestOut } from "@/api/nexuscore/model";

interface DailyActionsMenuProps {
    daily: DailyQuestOut;
    /** Past days can't be re-rolled (Nexuscore returns 400). */
    canReroll: boolean;
}

/** The "⋯" menu on a day card, like QuestCard's actions menu. */
export function DailyActionsMenu({ daily, canReroll }: DailyActionsMenuProps) {
    const [rerollOpen, setRerollOpen] = useState(false);
    const { openEditor } = useQuestEditor();
    const edited = isDailyEdited(daily);

    return (
        <>
            <DropdownMenu>
                <DropdownMenuTrigger asChild>
                    <Button
                        variant="ghost"
                        size="sm"
                        className="relative z-10 h-6 w-6 shrink-0 p-0 hover:bg-accent/60 transition-all duration-200 hover:scale-105"
                    >
                        <DotsThreeVerticalIcon className="h-4 w-4 text-muted-foreground" weight="bold" />
                        <span className="sr-only">Day actions</span>
                    </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56">
                    {canReroll && (
                        <DropdownMenuItem onClick={() => setRerollOpen(true)} className="gap-3 cursor-pointer">
                            <ArrowsClockwiseIcon className="h-4 w-4 text-amber-600 dark:text-amber-400" weight="duotone" />
                            <div className="flex flex-col gap-0.5 flex-1">
                                <span className="text-sm">Re-roll day</span>
                                <span className={edited ? "text-xs text-amber-600 dark:text-amber-400" : "text-xs text-muted-foreground"}>
                                    {edited ? "Discards your edits" : "Replace with a new roll"}
                                </span>
                            </div>
                        </DropdownMenuItem>
                    )}
                    {daily.template_id !== null && (
                        <DropdownMenuItem asChild className="gap-3 cursor-pointer">
                            <Link to="/admin/quests/daily/templates/$templateId" params={{ templateId: `${daily.template_id}` }}>
                                <StackIcon className="h-4 w-4 text-muted-foreground" weight="duotone" />
                                <div className="flex flex-col gap-0.5 flex-1">
                                    <span className="text-sm">Open template</span>
                                    <span className="text-xs text-muted-foreground">Changes apply to future days</span>
                                </div>
                            </Link>
                        </DropdownMenuItem>
                    )}
                    <DropdownMenuItem
                        onClick={() => openEditor({ kind: "duplicate", sourceId: daily.quest.quest_id })}
                        className="gap-3 cursor-pointer"
                    >
                        <CopyIcon className="h-4 w-4 text-muted-foreground" weight="duotone" />
                        <div className="flex flex-col gap-0.5 flex-1">
                            <span className="text-sm">Duplicate as quest</span>
                            <span className="text-xs text-muted-foreground">Pick a type and dates</span>
                        </div>
                    </DropdownMenuItem>
                </DropdownMenuContent>
            </DropdownMenu>

            <RerollDailyDialog daily={daily} open={rerollOpen} onOpenChange={setRerollOpen} />
        </>
    );
}
