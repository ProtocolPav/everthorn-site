import { Link } from "@tanstack/react-router";
import { SignOutIcon } from "@phosphor-icons/react";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar.tsx";
import { SidebarMenu, SidebarMenuButton, SidebarMenuItem } from "@/components/ui/sidebar.tsx";
import { useEverthornMember } from "@/hooks/use-everthorn-member.ts";
import { authClient } from "@/lib/auth-client.ts";

/**
 * The signed-in staff member, as the way out of the admin back to the main
 * site. Signing out happens on the main site. This is the one place that
 * shows a Discord picture instead of the Minecraft head: it is you, signed in
 * with Discord, not a player in a list.
 */
export function AdminFooter() {
    const { data: session } = authClient.useSession();
    const { thornyUser } = useEverthornMember();
    const name = thornyUser?.username ?? session?.user?.name ?? "…";

    return (
        <SidebarMenu>
            <SidebarMenuItem>
                <SidebarMenuButton size="lg" asChild tooltip="Back to everthorn.net">
                    <Link to="/">
                        <Avatar className="size-8 rounded-full">
                            <AvatarImage src={session?.user?.image ?? undefined} alt="" />
                            <AvatarFallback className="text-xs">{name.slice(0, 1).toUpperCase()}</AvatarFallback>
                        </Avatar>
                        <span className="grid flex-1 text-left leading-tight">
                            <span className="truncate text-sm">{name}</span>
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
