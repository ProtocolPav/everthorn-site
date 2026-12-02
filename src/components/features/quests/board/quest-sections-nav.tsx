import { Link } from "@tanstack/react-router";

const LINK = "whitespace-nowrap rounded-lg px-2.5 py-2 text-sm sm:px-3 text-muted-foreground transition-colors hover:bg-muted/60 hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring";

/** The quest board's header tabs: the board itself and the daily quests. */
function QuestSectionsNav() {
    return (
        <nav aria-label="Quest sections" data-slot="quest-sections-nav" className="flex gap-1">
            <Link to="/admin/quests" search={{}} className={LINK} activeOptions={{ exact: true }} activeProps={{ className: "bg-muted font-bold text-foreground", "aria-current": "page" }}>
                Quest board
            </Link>
            <Link to="/admin/quests/daily" className={LINK}>
                Daily quests
            </Link>
        </nav>
    );
}

export { QuestSectionsNav };
