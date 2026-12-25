import { useCallback, useEffect } from "react";
import { useNavigate, useSearch } from "@tanstack/react-router";

import type { WikiSort } from "@/components/features/wiki/config/wiki-options.ts";
import { parseWikiView, rememberWikiView, viewSort, withSort, type WikiView } from "@/components/features/wiki/lib/wiki-view.ts";

/** The wiki's filters and order. They live in the page's address, and are remembered for the way back. */
export function useWikiView() {
    const view = useSearch({ from: "/_main/wiki/" });
    const navigate = useNavigate({ from: "/wiki" });

    useEffect(() => rememberWikiView(view), [view]);

    const show = useCallback(
        (next: WikiView) => {
            // Before going there: the route brings back the remembered view when an address has none
            rememberWikiView(next);
            void navigate({ to: "/wiki", search: next, replace: true, resetScroll: false });
        },
        [navigate],
    );

    return {
        view,
        sort: viewSort(view),
        setSort: (sort: WikiSort) => show(withSort(view, sort)),
        /** Choosing a category lets go of the project status, which belongs to one category. */
        filter: (change: Pick<WikiView, "category" | "query" | "status" | "tags">) => {
            const status = "category" in change ? undefined : view.status;
            show(parseWikiView({ ...view, status, ...change }));
        },
        showAll: () => show(parseWikiView({ category: "all", sortBy: view.sortBy, sortOrder: view.sortOrder })),
        showFrontPage: () => show({}),
    };
}
