import { useState } from "react";
import { keepPreviousData } from "@tanstack/react-query";

import type { UserOut } from "@/api/nexuscore/model";
import { useListUsersV1GuildsMeUsersGet } from "@/api/nexuscore/users/users.ts";
import { useDebounce } from "@/hooks/use-debounce.ts";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command.tsx";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover.tsx";
import { PlayerName, playerFromUser } from "./player-row.tsx";

interface PlayerPickerProps {
    /** The button that opens the picker. */
    children: React.ReactNode;
    onSelect: (user: UserOut) => void;
    /** Leave this player out, e.g. the current owner. */
    excludeId?: number;
    /** What the search box asks for. */
    placeholder?: string;
    align?: React.ComponentProps<typeof PopoverContent>["align"];
}

/**
 * Choose a member: a shadcn Popover with a Command list that searches the
 * NexusCore user list by name and gamertag as you type.
 */
function PlayerPicker({ children, onSelect, excludeId, placeholder = "Search name or gamertag…", align = "end" }: PlayerPickerProps) {
    const [open, setOpen] = useState(false);
    const [search, setSearch] = useState("");
    const term = useDebounce(search.trim(), 250);
    const { data, isFetching } = useListUsersV1GuildsMeUsersGet(
        { search: term || undefined, active: true, limit: 8, sort_by: "username", sort_order: "asc" },
        { query: { enabled: open, placeholderData: keepPreviousData } },
    );
    const users = (data?.items ?? []).filter((user) => user.thorny_id !== excludeId);

    return (
        <Popover
            open={open}
            onOpenChange={(next) => {
                setOpen(next);
                if (!next) setSearch("");
            }}
        >
            <PopoverTrigger asChild>{children}</PopoverTrigger>
            <PopoverContent align={align} className="w-72 p-0">
                {/* The API filters, so cmdk only handles the keyboard. */}
                <Command shouldFilter={false}>
                    <CommandInput value={search} onValueChange={setSearch} placeholder={placeholder} />
                    <CommandList>
                        <CommandEmpty>{isFetching ? "Searching…" : "No players found"}</CommandEmpty>
                        {users.length > 0 && (
                            <CommandGroup>
                                {users.map((user) => (
                                    <CommandItem
                                        key={user.thorny_id}
                                        value={String(user.thorny_id)}
                                        onSelect={() => {
                                            onSelect(user);
                                            setOpen(false);
                                            setSearch("");
                                        }}
                                    >
                                        <PlayerName player={playerFromUser(user)} withGamertag />
                                    </CommandItem>
                                ))}
                            </CommandGroup>
                        )}
                    </CommandList>
                </Command>
            </PopoverContent>
        </Popover>
    );
}

export { PlayerPicker };
export type { PlayerPickerProps };
