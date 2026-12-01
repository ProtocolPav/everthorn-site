import { useEffect, useMemo, useState } from "react";
import { formatDate } from "date-fns";
import { useNavigate } from "@tanstack/react-router";
import { MagnifyingGlassIcon, PlusIcon } from "@phosphor-icons/react";
import { Button } from "@/components/ui/button.tsx";
import { Kbd } from "@/components/ui/kbd.tsx";
import {
    CommandDialog,
    CommandEmpty,
    CommandGroup,
    CommandInput,
    CommandItem,
    CommandList,
} from "@/components/ui/command.tsx";
import { PlayerAvatar } from "@/components/features/quests/hub/player-avatar.tsx";
import { PLAYER_STATUS_LABELS } from "@/components/features/quests/hub/quest-progress-status.tsx";
import { useQuestEditor } from "@/components/features/quests/editor/quest-editor-dialog.tsx";
import { useListQuestsV1GuildsMeQuestsGet } from "@/api/nexuscore/quests/quests.ts";
import { REGULAR_QUEST_LIST_PARAMS } from "@/config/quests/constants.ts";
import { getQuestLifecycle } from "@/lib/quest-lifecycle.ts";
import { getPreviewPlayers } from "@/lib/quest-progress-preview.ts";
import { cn } from "@/lib/utils.ts";

const lifecycleDot = {
    active: "bg-emerald-500",
    scheduled: "bg-amber-500",
    expired: "bg-muted-foreground/50",
} as const;

/**
 * "Find a quest or a player": every quest ever made (past ones too) and the
 * players on live quests. Opens from the header button or ⌘K / Ctrl+K.
 */
function QuestSearch() {
    const [open, setOpen] = useState(false);
    const navigate = useNavigate();
    const { openEditor } = useQuestEditor();
    const { data: quests } = useListQuestsV1GuildsMeQuestsGet(REGULAR_QUEST_LIST_PARAMS);

    useEffect(() => {
        function onKeyDown(event: KeyboardEvent) {
            if (event.key.toLowerCase() === "k" && (event.metaKey || event.ctrlKey)) {
                event.preventDefault();
                setOpen((current) => !current);
            }
        }
        window.addEventListener("keydown", onKeyDown);
        return () => window.removeEventListener("keydown", onKeyDown);
    }, []);

    const sortedQuests = useMemo(
        () => [...(quests ?? [])].sort((a, b) => new Date(b.start_time).getTime() - new Date(a.start_time).getTime()),
        [quests],
    );

    // TODO(backend): search real players once nexuscore can list a quest's players.
    const players = useMemo(
        () =>
            sortedQuests
                .filter((quest) => getQuestLifecycle(quest) === "active")
                .flatMap((quest) => getPreviewPlayers(quest).map((player) => ({ player, quest }))),
        [sortedQuests],
    );

    function go(action: () => void) {
        setOpen(false);
        action();
    }

    return (
        <>
            <Button
                variant="outline"
                size="sm"
                data-slot="quest-search-trigger"
                className="w-56 justify-start gap-2 text-muted-foreground max-md:w-auto"
                onClick={() => setOpen(true)}
            >
                <MagnifyingGlassIcon />
                <span className="max-md:sr-only">Find a quest or a player</span>
                <Kbd className="ml-auto max-md:hidden">⌘K</Kbd>
            </Button>

            <CommandDialog
                open={open}
                onOpenChange={setOpen}
                title="Find a quest or a player"
                description="Search every quest, including past ones, and the players on live quests."
                className="sm:max-w-xl"
            >
                <CommandInput placeholder="Quest title, tag, #ID or player name" />
                <CommandList className="max-h-[60vh]">
                    <CommandEmpty>Nothing matches. Try a tag, a quest #ID or part of a gamertag.</CommandEmpty>

                    <CommandGroup heading="Quests">
                        {sortedQuests.map((quest) => {
                            const lifecycle = getQuestLifecycle(quest);
                            const when =
                                lifecycle === "active"
                                    ? `live until ${formatDate(new Date(quest.end_time), "MMM d")}`
                                    : lifecycle === "scheduled"
                                        ? `opens ${formatDate(new Date(quest.start_time), "MMM d")}`
                                        : `ran ${formatDate(new Date(quest.start_time), "MMM d, yyyy")}`;
                            return (
                                <CommandItem
                                    key={quest.quest_id}
                                    value={`quest-${quest.quest_id} ${quest.title} ${quest.tags.join(" ")} #${quest.quest_id}`}
                                    onSelect={() => go(() => navigate({ to: "/admin/quests/$id", params: { id: `${quest.quest_id}` } }))}
                                >
                                    <span className={cn("size-2 shrink-0 rounded-full", lifecycleDot[lifecycle])} aria-hidden="true" />
                                    <span className="flex min-w-0 flex-col">
                                        <span className="truncate font-medium">{quest.title}</span>
                                        <span className="truncate text-xs text-muted-foreground">
                                            #{quest.quest_id}, {when}
                                            {quest.tags.length > 0 && `, ${quest.tags.join(", ")}`}
                                        </span>
                                    </span>
                                </CommandItem>
                            );
                        })}
                    </CommandGroup>

                    {players.length > 0 && (
                        <CommandGroup heading="Players on live quests">
                            {players.map(({ player, quest }) => (
                                <CommandItem
                                    key={`${quest.quest_id}-${player.thorny_id}`}
                                    value={`player-${quest.quest_id}-${player.thorny_id} ${player.username} ${player.gamertag ?? ""}`}
                                    onSelect={() =>
                                        go(() =>
                                            navigate({
                                                to: "/admin/quests/$id",
                                                params: { id: `${quest.quest_id}` },
                                                search: { tab: "players", player: player.thorny_id },
                                            }),
                                        )
                                    }
                                >
                                    <PlayerAvatar name={player.username} />
                                    <span className="flex min-w-0 flex-col">
                                        <span className="truncate font-medium">
                                            {player.username} <span className="font-normal text-muted-foreground">{player.gamertag}</span>
                                        </span>
                                        <span className="truncate text-xs text-muted-foreground">
                                            {PLAYER_STATUS_LABELS[player.progress.status]} on {quest.title}
                                        </span>
                                    </span>
                                </CommandItem>
                            ))}
                        </CommandGroup>
                    )}

                    <CommandGroup heading="Actions">
                        <CommandItem value="action-new-quest create new quest" onSelect={() => go(() => openEditor({ kind: "new" }))}>
                            <PlusIcon />
                            Create a new quest
                        </CommandItem>
                    </CommandGroup>
                </CommandList>
            </CommandDialog>
        </>
    );
}

export { QuestSearch };
