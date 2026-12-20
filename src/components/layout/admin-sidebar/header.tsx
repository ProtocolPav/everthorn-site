import { MagnifyingGlassIcon, SquareHalfIcon } from "@phosphor-icons/react";

import {
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuItem,
    useSidebar,
} from "@/components/ui/sidebar.tsx";
import { Kbd } from "@/components/ui/kbd.tsx";
import { useQuestSearch } from "@/components/features/quests/search/quest-search.tsx";

/**
 * The logo row is the collapse button, so the toggle stays in one place
 * whether the sidebar is open or not. Collapsed, the logo turns into the
 * toggle icon on hover. Then search.
 */
export function AdminHeader() {
    const { toggleSidebar, state } = useSidebar();
    const { openSearch } = useQuestSearch();

    return (
        <SidebarMenu>
            <SidebarMenuItem>
                <SidebarMenuButton
                    size="lg"
                    onClick={toggleSidebar}
                    tooltip={state === "collapsed" ? "Expand sidebar" : undefined}
                    aria-label={state === "collapsed" ? "Expand sidebar" : "Collapse sidebar"}
                    className="group/header"
                >
                    <span className="grid size-8 shrink-0 place-items-center rounded-lg">
                        <img
                            src="https://cdn.everthorn.net/img/everthorn-logo-2026.png"
                            alt=""
                            className="size-6 group-data-[collapsible=icon]:group-hover/header:hidden"
                        />
                        <SquareHalfIcon
                            weight="bold"
                            className="hidden group-data-[collapsible=icon]:group-hover/header:block"
                        />
                    </span>
                    <span className="grid flex-1 text-left leading-tight">
                        <span className="truncate text-sm font-bold">Everthorn</span>
                        <span className="truncate text-xs font-light text-muted-foreground">Admin Dashboard</span>
                    </span>
                    <SquareHalfIcon weight="bold" className="mr-1 text-muted-foreground" />
                </SidebarMenuButton>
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
