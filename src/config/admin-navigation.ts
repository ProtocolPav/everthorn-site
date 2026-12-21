// @/config/admin-navigation.ts

import {
    BookOpenTextIcon,
    BroadcastIcon,
    BuildingsIcon,
    CalendarBlankIcon,
    DatabaseIcon,
    Icon as PhosphorIcon,
    MapTrifoldIcon,
    PulseIcon,
    ScrollIcon,
    SquaresFourIcon,
    SunIcon,
    UsersIcon,
    WebhooksLogoIcon,
} from "@phosphor-icons/react"

/** What the sidebar can show next to an item; filled in by useAdminNavBadges. */
export type AdminNavBadge = "pendingProjects" | "questsNeedingAttention" | "dailiesNeedingFix" | "serverStatus"

export interface AdminNavItem {
    href: string
    icon: PhosphorIcon
    label: string
    badge?: AdminNavBadge
}

export interface AdminNavGroup {
    /** Shown above the group; the first group has none. */
    label?: string
    items: AdminNavItem[]
}

/** The admin sidebar, top to bottom. See docs/design/admin.md, Layout. */
export const adminNavigation: AdminNavGroup[] = [
    {
        items: [{ href: "/admin", icon: SquaresFourIcon, label: "Overview" }],
    },
    {
        label: "Community",
        items: [
            { href: "/admin/players", icon: UsersIcon, label: "Players" },
            { href: "/admin/projects", icon: BuildingsIcon, label: "Projects", badge: "pendingProjects" },
            { href: "/admin/events", icon: CalendarBlankIcon, label: "Events" },
        ],
    },
    {
        label: "Quests",
        items: [
            { href: "/admin/quests", icon: ScrollIcon, label: "Quests", badge: "questsNeedingAttention" },
            { href: "/admin/quests/daily", icon: SunIcon, label: "Daily quests", badge: "dailiesNeedingFix" },
        ],
    },
    {
        label: "World & server",
        items: [
            { href: "/admin/map", icon: MapTrifoldIcon, label: "Map & pins" },
            { href: "/admin/activity", icon: PulseIcon, label: "Activity log" },
            { href: "/admin/geode", icon: BroadcastIcon, label: "Geode panel", badge: "serverStatus" },
        ],
    },
    {
        label: "Team",
        items: [{ href: "/admin/guidelines", icon: BookOpenTextIcon, label: "Guidelines" }],
    },
]

/** External links, pinned to the bottom of the sidebar. */
export const adminExternalLinks: AdminNavItem[] = [
    { href: "https://databasus.everthorn.net", icon: DatabaseIcon, label: "Databasus" },
    { href: "https://api.everthorn.net/docs", icon: WebhooksLogoIcon, label: "API docs" },
]
