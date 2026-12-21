import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { formatDate, startOfTomorrow } from "date-fns";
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
import { PlayerHead } from "@/components/admin/player-head.tsx";
import { PLAYER_STATUS_LABELS } from "@/components/features/quests/player-status.ts";
import { useQuestEditor } from "@/components/features/quests/editor/quest-editor-dialog.tsx";
import { useQueries } from "@tanstack/react-query";
import {
    getListQuestProgressV1GuildsMeQuestsProgressUserThornyIdGetQueryOptions,
    useListQuestsV1GuildsMeQuestsGet,
} from "@/api/nexuscore/quests/quests.ts";
import { REGULAR_QUEST_LIST_PARAMS } from "@/config/quests/constants.ts";
import { getQuestLifecycle } from "@/lib/quest-lifecycle.ts";
import { getUserDisplayName, useUserSearch } from "@/hooks/use-guild-users.ts";
import { cn } from "@/lib/utils.ts";
import { getRerunWindow } from "@/lib/quest-board.ts";
import { questTypeLabel } from "@/components/features/quests/quest-type-tag.tsx";
import type { QuestOut, QuestProgressOut } from "@/api/nexuscore/model";

interface QuestSearchContextValue {
    openSearch: () => void;
}

const QuestSearchContext = createContext<QuestSearchContextValue | null>(null);

/** Opens the quest search from anywhere in the admin area, e.g. a "Search all quests" button. */
function useQuestSearch(): QuestSearchContextValue {
    const context = useContext(QuestSearchContext);
    if (!context) throw new Error("useQuestSearch must be used inside QuestSearchProvider");
    return context;
}

/** The header button that opens the search. */
function QuestSearch() {
    const { openSearch } = useQuestSearch();

    return (
        <Button
            variant="outline"
            size="sm"
            data-slot="quest-search-trigger"
            className="w-56 justify-start gap-2 text-muted-foreground max-md:w-auto"
            onClick={openSearch}
        >
            <MagnifyingGlassIcon />
            <span className="max-md:sr-only">Find a quest or a player</span>
            <Kbd className="ml-auto max-md:hidden">⌘K</Kbd>
        </Button>
    );
}

const lifecycleDot = {
    active: "bg-emerald-500",
    scheduled: "bg-amber-500",
    expired: "bg-muted-foreground/50",
} as const;

/** Player search starts after this many characters, so one letter doesn't match half the guild. */
const MIN_PLAYER_SEARCH = 2;

/**
 * "Find a quest or a player": every quest ever made (past ones too) and the
 * players on live quests. Hosts the search dialog for the admin area; it
 * opens from useQuestSearch(), the header button, or ⌘K / Ctrl+K.
 */
function QuestSearchProvider({ children }: { children: React.ReactNode }) {
    const [open, setOpen] = useState(false);
    const [term, setTerm] = useState("");
    const navigate = useNavigate();
    const { openEditor } = useQuestEditor();
    // Only fetched while the search is open (the board has usually cached it already).
    const { data: quests } = useListQuestsV1GuildsMeQuestsGet(REGULAR_QUEST_LIST_PARAMS, { query: { enabled: open } });
    const value = useMemo(() => ({ openSearch: () => setOpen(true) }), []);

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

    // Players: search the guild, then find each match's progress on a live quest.
    const playerTerm = open && term.trim().length >= MIN_PLAYER_SEARCH ? term : "";
    const { data: userResults } = useUserSearch(playerTerm, 8);
    const matchedUsers = playerTerm ? (userResults?.items ?? []) : [];
    const progressQueries = useQueries({
        queries: matchedUsers.map((user) => getListQuestProgressV1GuildsMeQuestsProgressUserThornyIdGetQueryOptions(user.thorny_id)),
    });
    const progressData = progressQueries.map((query) => query.data);

    const players = useMemo(() => {
        const liveQuests = new Map(
            sortedQuests.filter((quest) => getQuestLifecycle(quest) === "active").map((quest) => [quest.quest_id, quest]),
        );

        return matchedUsers.flatMap((user, index) => {
            const progress = (progressData[index] ?? [])
                .filter((attempt) => liveQuests.has(attempt.quest_id))
                .reduce<QuestProgressOut | undefined>(
                    (latest, attempt) => (!latest || attempt.accept_time > latest.accept_time ? attempt : latest),
                    undefined,
                );
            if (!progress) return [];
            return [{ user, name: getUserDisplayName(user), progress, quest: liveQuests.get(progress.quest_id)! }];
        });
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [sortedQuests, matchedUsers, ...progressData]);

    function rerun(quest: QuestOut) {
        const rerunWindow = getRerunWindow(quest, startOfTomorrow());
        openEditor(
            { kind: "duplicate", sourceId: quest.quest_id, range: { start: rerunWindow.start.toISOString(), end: rerunWindow.end.toISOString() } },
            { title: `Rerun of ${quest.title}` },
        );
    }

    function go(action: () => void) {
        setOpen(false);
        action();
    }

    return (
        <QuestSearchContext.Provider value={value}>
            {children}

            <CommandDialog
                open={open}
                onOpenChange={(next) => {
                    setOpen(next);
                    if (!next) setTerm("");
                }}
                title="Find a quest or a player"
                description="Search every quest, including past ones, and the players on live quests."
                className="sm:max-w-xl"
            >
                <CommandInput placeholder="Quest title, tag, #ID or player name" value={term} onValueChange={setTerm} />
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
                                    <span className={cn("size-[9px] shrink-0 rounded-full", lifecycleDot[lifecycle])} aria-hidden="true" />
                                    <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                                        <span className="truncate font-almendra text-lg leading-tight">{quest.title}</span>
                                        <span className="truncate text-[13px] text-muted-foreground">
                                            {questTypeLabel(quest.quest_type)}, {when}
                                        </span>
                                    </span>
                                    {/* Quick actions hide on phones to leave the title room; the quest page has both. */}
                                    <Button
                                        size="sm"
                                        variant="ghost"
                                        className="text-lapis-ink hover:bg-lapis-soft hover:text-lapis-ink max-sm:hidden"
                                        onClick={(event) => {
                                            event.stopPropagation();
                                            go(() => openEditor({ kind: "edit", questId: quest.quest_id }));
                                        }}
                                    >
                                        Edit
                                    </Button>
                                    <Button
                                        size="sm"
                                        variant="outline"
                                        className="max-sm:hidden"
                                        onClick={(event) => {
                                            event.stopPropagation();
                                            go(() => rerun(quest));
                                        }}
                                    >
                                        Rerun
                                    </Button>
                                </CommandItem>
                            );
                        })}
                    </CommandGroup>

                    {players.length > 0 && (
                        <CommandGroup heading="Players on live quests">
                            {players.map(({ user, name, progress, quest }) => (
                                <CommandItem
                                    key={`${quest.quest_id}-${user.thorny_id}`}
                                    // Includes every field the server searched, so the list's own filter keeps the match.
                                    value={`player-${quest.quest_id}-${user.thorny_id} ${user.username ?? ""} ${user.gamertag ?? ""} ${user.whitelist ?? ""}`}
                                    onSelect={() =>
                                        go(() =>
                                            navigate({
                                                to: "/admin/quests/$id",
                                                params: { id: `${quest.quest_id}` },
                                                search: { tab: "players", player: user.thorny_id },
                                            }),
                                        )
                                    }
                                >
                                    <PlayerHead xuid={user.xuid} name={name} size={32} patron={user.patron} />
                                    <span className="flex min-w-0 flex-1 flex-col">
                                        <span className="truncate font-bold">
                                            {name}{" "}
                                            {user.username && <span className="font-normal text-muted-foreground">{user.gamertag}</span>}
                                        </span>
                                        <span className="truncate text-[13px] text-muted-foreground">
                                            {PLAYER_STATUS_LABELS[progress.status]} on {quest.title}
                                        </span>
                                    </span>
                                    <span className="shrink-0 text-[13px] font-bold text-lapis-ink max-sm:hidden">Edit progress</span>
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
        </QuestSearchContext.Provider>
    );
}

export { QuestSearch, QuestSearchProvider, useQuestSearch };
