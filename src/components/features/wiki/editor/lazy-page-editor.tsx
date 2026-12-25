import { lazy, Suspense } from "react";

import { WikiArticleDetailSkeleton } from "@/components/features/wiki/page/article-skeleton.tsx";

const PageEditor = lazy(() => import("@/components/features/wiki/editor/page-editor.tsx").then((module) => ({ default: module.WikiPageEditor })));

/** The page editor, only loaded once someone writes. */
export function WikiPageEditor(props: React.ComponentProps<typeof PageEditor>) {
    return (
        <Suspense fallback={<WikiArticleDetailSkeleton />}>
            <PageEditor {...props} />
        </Suspense>
    );
}
