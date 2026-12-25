import { createFileRoute } from "@tanstack/react-router";

import { WikiAccessDeniedScreen } from "@/components/errors/wiki-access-denied.tsx";
import { WikiPageEditor } from "@/components/features/wiki/editor/lazy-page-editor.tsx";
import { WikiArticleDetailSkeleton } from "@/components/features/wiki/page/article-skeleton.tsx";
import { useEverthornMember } from "@/hooks/use-everthorn-member.ts";

export const Route = createFileRoute("/_main/wiki/new")({
    component: WikiNewPage,
    validateSearch: (search: Record<string, unknown>): { slug?: string } => {
        const slug = typeof search.slug === "string" ? search.slug.trim() : "";
        return slug ? { slug } : {};
    },
});

function WikiNewPage() {
    const { slug } = Route.useSearch();
    const { isCM, isMember, isLoading, thornyUser } = useEverthornMember();

    if (isLoading) return <WikiArticleDetailSkeleton />;
    if (!isMember || !thornyUser) return <WikiAccessDeniedScreen />;

    return <WikiPageEditor page={null} wantedSlug={slug} writer={thornyUser} isStaff={isCM} />;
}
