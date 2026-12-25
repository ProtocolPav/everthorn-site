import { useRouterState } from "@tanstack/react-router";

import { events } from "@/config/events.ts";
import { getNavSection } from "@/config/navigation.ts";
import { useEverthornMember } from "@/hooks/use-everthorn-member.ts";
import { useNow } from "@/hooks/use-now.ts";
import { useScrolledPast } from "@/hooks/use-scrolled-past.ts";
import { isEventLive } from "@/lib/events.ts";
import { Desktop } from "./desktop";
import { Mobile } from "./mobile";

/**
 * The public site's header (docs/design/public.md). It floats over the top of the page and docks against
 * the screen's edge once the page is scrolled. It takes up `--navbar-space` at the top; a page whose
 * cover should run up behind it starts with `under-navbar`.
 */
export default function SiteHeader() {
    const docked = useScrolledPast(16);
    const section = useRouterState({ select: (state) => getNavSection(state.location.pathname) });
    const member = useEverthornMember();
    const now = new Date(useNow());
    const liveEvent = events.find((event) => !event.hidden && isEventLive(event, now)) ?? null;
    const bar = { docked, section, now, liveEvent, member };

    return (
        <header data-slot="site-header" className="sticky top-0 z-40 mb-(--navbar-float) h-(--navbar-height)">
            <Desktop {...bar} />
            <Mobile {...bar} />
        </header>
    );
}
