import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowsClockwiseIcon, CopyIcon, DotsThreeIcon, PencilSimpleIcon, ScrollIcon, StackIcon } from "@phosphor-icons/react";
import { Button } from "@/components/ui/button.tsx";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu.tsx";
import { RerollDailyDialog } from "@/components/features/quests/daily/reroll-daily-dialog.tsx";
import { useQuestEditor } from "@/components/features/quests/editor/quest-editor-dialog.tsx";
import { isDailyEdited } from "@/components/features/quests/daily/lib/daily-quests.ts";
import type { DailyQuestOut } from "@/api/nexuscore/model";

interface DailyActionsMenuProps {
    daily: DailyQuestOut;
    /** Days that have closed can't be re-rolled (nexuscore returns 400). */
    canReroll: boolean;
}

/** The ⋯ menu on a day: open, edit, reroll, its template, or copy it as a regular quest. */
export function DailyActionsMenu({ daily, canReroll }: DailyActionsMenuProps) {
    const [rerollOpen, setRerollOpen] = useState(false);
    const { openEditor } = useQuestEditor();
    const edited = isDailyEdited(daily);

    return (
        <>
            <DropdownMenu>
                <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="icon-sm" className="shrink-0 text-muted-foreground" aria-label={`Actions for ${daily.quest.title}`}>
                        <DotsThreeIcon weight="bold" />
                    </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56">
                    <DropdownMenuItem asChild>
                        <Link to="/admin/quests/$id" params={{ id: `${daily.quest.quest_id}` }}>
                            <ScrollIcon /> Open quest
                        </Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => openEditor({ kind: "edit", questId: daily.quest.quest_id })}>
                        <PencilSimpleIcon /> Edit this day
                    </DropdownMenuItem>
                    {canReroll && (
                        <DropdownMenuItem onClick={() => setRerollOpen(true)}>
                            <ArrowsClockwiseIcon />
                            <span className="flex flex-col">
                                Reroll
                                {edited && <span className="text-xs text-amber-500">Discards your edits</span>}
                            </span>
                        </DropdownMenuItem>
                    )}
                    <DropdownMenuSeparator />
                    {daily.template_id !== null && (
                        <DropdownMenuItem asChild>
                            <Link to="/admin/quests/daily/templates/$templateId" params={{ templateId: `${daily.template_id}` }}>
                                <StackIcon /> Open template
                            </Link>
                        </DropdownMenuItem>
                    )}
                    <DropdownMenuItem onClick={() => openEditor({ kind: "duplicate", sourceId: daily.quest.quest_id })}>
                        <CopyIcon /> Copy as a regular quest
                    </DropdownMenuItem>
                </DropdownMenuContent>
            </DropdownMenu>

            <RerollDailyDialog daily={daily} open={rerollOpen} onOpenChange={setRerollOpen} />
        </>
    );
}
