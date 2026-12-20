import { Link } from "@tanstack/react-router";
import { SignOutIcon } from "@phosphor-icons/react";

import { SidebarMenu, SidebarMenuButton, SidebarMenuItem } from "@/components/ui/sidebar.tsx";
import { PlayerHead } from "@/components/admin/player-head.tsx";
import { playerFromUser } from "@/components/admin/player-row.tsx";
import { useEverthornMember } from "@/hooks/use-everthorn-member.ts";

/**
 * The signed-in staff member, as the way out of the admin back to the main
 * site. Signing out happens on the main site.
 */
export function AdminFooter() {
    const { thornyUser } = useEverthornMember();
    const player = thornyUser ? playerFromUser(thornyUser) : null;

    return (
        <SidebarMenu>
            <SidebarMenuItem>
                <SidebarMenuButton size="lg" asChild tooltip="Back to everthorn.net">
                    <Link to="/">
                        {player ? (
                            <PlayerHead
                                xuid={player.xuid}
                                name={player.name}
                                size={32}
                                patron={player.patron}
                                className="[--surface:var(--sidebar)]"
                            />
                        ) : (
                            <span className="size-8 shrink-0 rounded-md bg-muted" />
                        )}
                        <span className="grid flex-1 text-left leading-tight">
                            <span className="truncate text-sm">{player?.name ?? "…"}</span>
                            <span className="truncate text-xs font-light text-muted-foreground">
                                {thornyUser?.role ?? "Member"}
                            </span>
                        </span>
                        <SignOutIcon className="text-muted-foreground" aria-label="Leave the admin" />
                    </Link>
                </SidebarMenuButton>
            </SidebarMenuItem>
        </SidebarMenu>
    );
}
