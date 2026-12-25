import { useGetWikiPageV1GuildsMeWikiSlugGet } from "@/api/nexuscore/wiki-pages/wiki-pages.ts";
import type { SlugState } from "@/components/features/wiki/lib/page-draft.ts";
import { useDebounce } from "@/hooks/use-debounce.ts";

/** Whether a new page can have this link, asked shortly after typing stops. */
export function useSlugCheck(slug: string, enabled: boolean): SlugState {
    const asked = useDebounce(slug, 400);
    const { data, error, isFetching } = useGetWikiPageV1GuildsMeWikiSlugGet(asked, {
        query: { enabled: enabled && !!asked, retry: false, staleTime: 0, refetchOnWindowFocus: false },
    });

    if (!slug) return "empty";
    if (slug !== asked || isFetching) return "checking";
    if (error) return error.status === 404 ? "free" : "unknown";
    return data ? "taken" : "checking";
}
