import { Link } from "@tanstack/react-router";
import { MagnifyingGlassIcon } from "@phosphor-icons/react";

import {
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuItem,
    SidebarTrigger,
} from "@/components/ui/sidebar.tsx";
import { Kbd } from "@/components/ui/kbd.tsx";
import { useQuestSearch } from "@/components/features/quests/search/quest-search.tsx";

/** Logo, the collapse button and search. */
export function AdminHeader() {
    const { openSearch } = useQuestSearch();

    return (
        <SidebarMenu>
            <SidebarMenuItem className="flex items-center gap-1">
                <SidebarMenuButton size="lg" asChild className="flex-1">
                    <Link to="/admin">
                        <span className="grid size-8 shrink-0 place-items-center rounded-lg">
                            <img
                                src="https://cdn.everthorn.net/img/everthorn-logo-2026.png"
                                alt=""
                                className="size-6"
                            />
                        </span>
                        <span className="grid flex-1 text-left leading-tight">
                            <span className="truncate text-sm font-bold">Everthorn</span>
                            <span className="truncate text-xs font-light text-muted-foreground">Admin Dashboard</span>
                        </span>
                    </Link>
                </SidebarMenuButton>
                <SidebarTrigger className="text-muted-foreground group-data-[collapsible=icon]:hidden" />
            </SidebarMenuItem>
            <SidebarMenuItem>
                <SidebarMenuButton
                    tooltip="Search"
                    onClick={openSearch}
                    className="bg-sidebar-accent/50 font-light text-muted-foreground"
                >
                    <MagnifyingGlassIcon />
                    <span>Search…</span>
                    <Kbd className="ml-auto group-data-[collapsible=icon]:hidden">⌘K</Kbd>
                </SidebarMenuButton>
            </SidebarMenuItem>
        </SidebarMenu>
    );
}
