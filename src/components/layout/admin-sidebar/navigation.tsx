import { Link, useRouterState } from "@tanstack/react-router";
import { CaretRightIcon } from "@phosphor-icons/react";

import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible.tsx";
import {
    SidebarGroup,
    SidebarGroupLabel,
    SidebarMenu,
    SidebarMenuBadge,
    SidebarMenuButton,
    SidebarMenuItem,
} from "@/components/ui/sidebar.tsx";
import {
    adminExternalLinks,
    adminNavigation,
    type AdminNavBadge,
    type AdminNavItem,
} from "@/config/admin-navigation.ts";
import { useAdminNavBadges, type AdminNavBadges } from "@/components/layout/admin-sidebar/use-nav-badges.ts";

/**
 * Collapsed to icons, shadcn fades group labels out and slides them up over
 * the item above; without this they would still catch that item's clicks.
 */
const hiddenLabel = "group-data-[collapsible=icon]:pointer-events-none";

const ALL_HREFS = adminNavigation.flatMap((group) => group.items.map((item) => item.href));

/**
 * The item to highlight: the most specific one whose section contains the
 * path, so /admin/quests/daily/templates highlights Daily quests, not Quests.
 * Overview only matches itself.
 */
function getActiveHref(pathname: string): string | undefined {
    return ALL_HREFS.filter((href) =>
        href === "/admin" ? pathname === href || pathname === `${href}/` : pathname === href || pathname.startsWith(`${href}/`),
    ).sort((a, b) => b.length - a.length)[0];
}

/** An amber count for work waiting on staff, or a green dot for something live. */
function NavBadge({ kind, badges }: { kind: AdminNavBadge; badges: AdminNavBadges }) {

    if (kind === "serverStatus") {
        if (badges.serverUp === null) return null;
        return (
            <SidebarMenuBadge aria-label={badges.serverUp ? "Server online" : "Server offline"}>
                <span className={badges.serverUp ? "size-2 rounded-full bg-green-500" : "size-2 rounded-full bg-red-500"} />
            </SidebarMenuBadge>
        );
    }

    const count =
        kind === "pendingProjects"
            ? badges.pendingProjects
            : kind === "dailiesNeedingFix"
              ? badges.dailiesNeedingFix
              : badges.questsNeedingAttention;
    if (count === 0) return null;
    return (
        <SidebarMenuBadge className="rounded-sm bg-amber-500/10 text-amber-500 tabular-nums peer-hover/menu-button:text-amber-500 peer-data-[active=true]/menu-button:text-amber-500">
            {count}
        </SidebarMenuBadge>
    );
}

function NavItem({ item, active, badges }: { item: AdminNavItem; active: boolean; badges: AdminNavBadges }) {
    return (
        <SidebarMenuItem>
            <SidebarMenuButton asChild isActive={active} tooltip={item.label}>
                <Link to={item.href}>
                    <item.icon />
                    <span>{item.label}</span>
                </Link>
            </SidebarMenuButton>
            {item.badge && <NavBadge kind={item.badge} badges={badges} />}
        </SidebarMenuItem>
    );
}

/** The sidebar's groups, from config/admin-navigation.ts. */
export function Navigation() {
    const pathname = useRouterState({ select: (state) => state.location.pathname });
    const activeHref = getActiveHref(pathname);
    const badges = useAdminNavBadges();

    return (
        <>
            {adminNavigation.map((group, index) => (
                <SidebarGroup key={group.label ?? index} className="py-1">
                    {group.label && <SidebarGroupLabel className={hiddenLabel}>{group.label}</SidebarGroupLabel>}
                    <SidebarMenu>
                        {group.items.map((item) => (
                            <NavItem key={item.href} item={item} active={item.href === activeHref} badges={badges} />
                        ))}
                    </SidebarMenu>
                </SidebarGroup>
            ))}
        </>
    );
}

/**
 * Links to other Everthorn tools, pinned under the menu and closed by
 * default. Collapsed to icons, the links show without the label.
 */
export function ExternalLinks() {
    return (
        <Collapsible asChild className="group/links">
            <SidebarGroup className="shrink-0 py-1">
                <SidebarGroupLabel asChild className={hiddenLabel}>
                    <CollapsibleTrigger className="w-full hover:text-sidebar-foreground">
                        Links
                        <CaretRightIcon className="ml-auto transition-transform group-data-[state=open]/links:rotate-90" />
                    </CollapsibleTrigger>
                </SidebarGroupLabel>
                <CollapsibleContent forceMount className="data-[state=closed]:hidden group-data-[collapsible=icon]:!block">
                    <SidebarMenu>
                        {adminExternalLinks.map((item) => (
                            <SidebarMenuItem key={item.href}>
                                <SidebarMenuButton asChild tooltip={item.label} className="text-muted-foreground">
                                    <a href={item.href} target="_blank" rel="noreferrer">
                                        <item.icon />
                                        <span>{item.label}</span>
                                    </a>
                                </SidebarMenuButton>
                            </SidebarMenuItem>
                        ))}
                    </SidebarMenu>
                </CollapsibleContent>
            </SidebarGroup>
        </Collapsible>
    );
}
