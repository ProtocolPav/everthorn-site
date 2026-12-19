// @/config/admin-navigation.ts

import {
    HouseIcon,
    ShieldCheckIcon,
    Icon as PhosphorIcon,
    ConfettiIcon,
    CastleTurretIcon,
    SketchLogoIcon, SunIcon, MapTrifoldIcon, ShovelIcon, BroadcastIcon, ArrowSquareOutIcon, DatabaseIcon, WebhooksLogoIcon, ClockCounterClockwiseIcon
} from "@phosphor-icons/react"

type adminNavItem = {
    href?: string,
    icon: PhosphorIcon,
    label: string,
    sub_links?: {
        href: string,
        icon: PhosphorIcon,
        label: string,
    }[]
}

export const adminNavigationItems: adminNavItem[] = [
    { href: '/admin', icon: HouseIcon, label: 'Home' },
    { href: '/admin/guidelines', icon: ShieldCheckIcon, label: 'Guidelines' },
    { href: '/admin/events', icon: ConfettiIcon, label: 'Events' },
    { icon: SketchLogoIcon, label: 'Quests',
        sub_links: [
            {
                href: '/admin/quests',
                icon: SketchLogoIcon,
                label: 'All quests',
            },
            {
                href: '/admin/quests/daily',
                icon: SunIcon,
                label: 'Daily quests',
            },
        ]
    },
    { href: '/admin/interactions', icon: ShovelIcon, label: 'Interactions' },
    { icon: CastleTurretIcon, label: 'Projects & Pins',
        sub_links: [
            {
                href: '/admin/projects',
                icon: CastleTurretIcon,
                label: 'Projects',
            },
            {
                href: '/admin/pins',
                icon: CastleTurretIcon,
                label: 'Pins',
            },
            {
                href: '/admin/projects/review',
                icon: CastleTurretIcon,
                label: 'Project Applications',
            }
        ]
    },
    { href: '/admin/map', icon: MapTrifoldIcon, label: 'Map Editor' },
    { href: '/admin/geode', icon: BroadcastIcon, label: 'Geode Control Panel' },
    { href: '/admin/rollback', icon: ClockCounterClockwiseIcon, label: 'Rollback 2026' },

    { icon: ArrowSquareOutIcon, label: 'External Links',
        sub_links: [
            {
                href: 'https://databasus.everthorn.net',
                icon: DatabaseIcon,
                label: 'Databasus Portal',
            },
            {
                href: 'https://api.everthorn.net/docs',
                icon: WebhooksLogoIcon,
                label: 'API Docs',
            }
        ]
    },
]