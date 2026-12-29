import { useQueryClient } from "@tanstack/react-query";
import type { Value } from "platejs";

import type { ContentIn, PageOut } from "@/api/nexuscore/model";
import {
    getGetWikiPageV1GuildsMeWikiSlugGetQueryKey,
    invalidateGetWikiPageV1GuildsMeWikiSlugGet,
    invalidateListWikiPagesV1GuildsMeWikiGet,
    useCreateWikiPageV1GuildsMeWikiPost,
    usePartialUpdateWikiPageV1GuildsMeWikiSlugPatch,
} from "@/api/nexuscore/wiki-pages/wiki-pages.ts";
import { draftFields } from "@/components/features/wiki/lib/page-draft.ts";
import type { PageDraft } from "@/components/features/wiki/schemas/page-draft.ts";

interface PageToSave {
    draft: PageDraft;
    content: Value;
    published: boolean;
}

/** Saves a page, making it first when it is new. */
export function useSavePage(page: PageOut | null, writerId: number) {
    const queryClient = useQueryClient();
    const create = useCreateWikiPageV1GuildsMeWikiPost();
    const update = usePartialUpdateWikiPageV1GuildsMeWikiSlugPatch();

    const save = async ({ draft, content, published }: PageToSave): Promise<PageOut> => {
        const fields = {
            ...draftFields(draft),
            published,
            content: {
                data: content as unknown as ContentIn["data"],
                change_note: page ? "Updated Via Wiki Editor" : "Page created",
                edited_by: writerId,
                editor_type: "plate",
            },
        };
        const saved = page
            ? await update.mutateAsync({ slug: page.slug, data: fields })
            : await create.mutateAsync({ data: { ...fields, slug: draft.slug, author_id: writerId } });

        queryClient.setQueryData(getGetWikiPageV1GuildsMeWikiSlugGetQueryKey(saved.slug), saved);
        if (page) void invalidateGetWikiPageV1GuildsMeWikiSlugGet(queryClient, page.slug);
        void invalidateListWikiPagesV1GuildsMeWikiGet(queryClient);
        return saved;
    };

    return { save, isSaving: create.isPending || update.isPending };
}
