import { useState } from "react";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";
import { MagnifyingGlassIcon, PlusIcon } from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
    Dialog,
    DialogClose,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from "@/components/ui/dialog";
import { PlayerHead } from "@/components/admin/player-head.tsx";
import {
    createQuestProgressV1GuildsMeQuestsProgressPost,
    invalidateGetQuestStatisticsV1GuildsMeQuestsQuestIdStatisticsGet,
    invalidateListQuestProgressV1GuildsMeQuestsProgressUserThornyIdGet,
} from "@/api/nexuscore/quests/quests.ts";
import { getUserDisplayName, useUserSearch } from "@/hooks/use-guild-users.ts";
import { getApiErrorMessage } from "@/lib/nexuscore-errors.ts";
import type { QuestOut, UserOut } from "@/api/nexuscore/model";

interface AddPlayerDialogProps {
    quest: QuestOut;
    /** Players already on the quest, who can't be added again. */
    playerIds: number[];
}

/** Finds a guild member and puts them on the quest, as if they had accepted it in game. */
export function AddPlayerDialog({ quest, playerIds }: AddPlayerDialogProps) {
    const queryClient = useQueryClient();
    const [open, setOpen] = useState(false);
    const [query, setQuery] = useState("");
    const [adding, setAdding] = useState<number | null>(null);
    const search = useUserSearch(query);
    const onQuest = new Set(playerIds);
    const results = search.data?.items ?? [];

    async function add(user: UserOut) {
        const name = getUserDisplayName(user);
        setAdding(user.thorny_id);
        try {
            await createQuestProgressV1GuildsMeQuestsProgressPost({ thorny_id: user.thorny_id, quest_id: quest.quest_id });
            await Promise.all([
                invalidateListQuestProgressV1GuildsMeQuestsProgressUserThornyIdGet(queryClient, user.thorny_id),
                invalidateGetQuestStatisticsV1GuildsMeQuestsQuestIdStatisticsGet(queryClient, quest.quest_id),
            ]);
            toast.success(`${name} added to ${quest.title}`);
            setOpen(false);
            setQuery("");
        } catch (error) {
            toast.error(`Couldn't add ${name}`, { description: getApiErrorMessage(error, "Try again in a moment.") });
        } finally {
            setAdding(null);
        }
    }

    const term = query.trim();

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                <Button variant="outline">
                    <PlusIcon />
                    Add player
                </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-md">
                <DialogHeader>
                    <DialogTitle>Add a player</DialogTitle>
                    <DialogDescription>They start the quest as if they had accepted it in game.</DialogDescription>
                </DialogHeader>

                <div className="relative">
                    <MagnifyingGlassIcon className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                        autoFocus
                        value={query}
                        onChange={(event) => setQuery(event.target.value)}
                        placeholder="Username or gamertag"
                        className="pl-8"
                    />
                </div>

                <div className="flex max-h-64 flex-col divide-y overflow-y-auto rounded-md border">
                    {!term ? (
                        <p className="px-3 py-6 text-center text-sm text-muted-foreground">Type a name to find a player.</p>
                    ) : search.isError ? (
                        <p className="px-3 py-6 text-center text-sm text-muted-foreground">
                            Couldn't search players. {getApiErrorMessage(search.error, "Try again in a moment.")}
                        </p>
                    ) : search.isLoading ? (
                        <p className="px-3 py-6 text-center text-sm text-muted-foreground">Searching…</p>
                    ) : results.length === 0 ? (
                        <p className="px-3 py-6 text-center text-sm text-muted-foreground">No players match “{term}”.</p>
                    ) : (
                        results.map((user) => {
                            const name = getUserDisplayName(user);
                            const already = onQuest.has(user.thorny_id);
                            return (
                                <div key={user.thorny_id} className="flex items-center gap-3 px-3 py-2">
                                    <PlayerHead xuid={user.xuid} name={name} size={32} patron={user.patron} />
                                    <div className="flex min-w-0 flex-1 flex-col">
                                        <span className="truncate text-sm font-medium">{name}</span>
                                        {user.username && user.gamertag && (
                                            <span className="truncate text-[11px] text-muted-foreground">{user.gamertag}</span>
                                        )}
                                    </div>
                                    {already ? (
                                        <span className="text-xs text-muted-foreground">On this quest</span>
                                    ) : (
                                        <Button size="xs" variant="ghost" disabled={adding !== null} onClick={() => add(user)}>
                                            {adding === user.thorny_id ? "Adding…" : "Add"}
                                        </Button>
                                    )}
                                </div>
                            );
                        })
                    )}
                </div>

                <DialogFooter>
                    <DialogClose asChild>
                        <Button variant="outline" size="sm">
                            Close
                        </Button>
                    </DialogClose>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
