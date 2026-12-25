import {
    ConfettiIcon,
    FingerprintIcon,
    HouseIcon,
    MapTrifoldIcon,
    NewspaperClippingIcon,
    ShieldCheckIcon,
    type Icon,
} from "@phosphor-icons/react";

export type NavId = "home" | "map" | "wiki" | "events" | "guidelines" | "admin";

interface NavItem {
    id: NavId;
    href: string;
    icon: Icon;
    label: string;
    /** A link in the desktop bar. The phone menu lists every item. */
    inBar: boolean;
    /** Only for Community Managers. */
    admin?: boolean;
}

/** The site's main pages, in the order the header shows them. Wiki and Events also open a menu there. */
export const navigationItems: NavItem[] = [
    { id: "home", href: "/", icon: HouseIcon, label: "Home", inBar: false },
    { id: "map", href: "/map", icon: MapTrifoldIcon, label: "World Map", inBar: true },
    { id: "wiki", href: "/wiki", icon: NewspaperClippingIcon, label: "Wiki", inBar: true },
    { id: "events", href: "/events", icon: ConfettiIcon, label: "Events", inBar: true },
    { id: "guidelines", href: "/guidelines", icon: ShieldCheckIcon, label: "Guidelines", inBar: true },
    { id: "admin", href: "/admin", icon: FingerprintIcon, label: "Admin", inBar: false, admin: true },
];

/** Which main page a path belongs to: "/wiki/spawn-village" is in the wiki. Null for pages the header doesn't list. */
export function getNavSection(pathname: string): NavId | null {
    const item = navigationItems.find(({ href }) => pathname === href || (href !== "/" && pathname.startsWith(`${href}/`)));
    return item?.id ?? null;
}
