import { lazy, Suspense, useState } from "react";

import { WikiArticleDetailSkeleton } from "@/components/features/wiki/page/article-skeleton.tsx";

type PageEditor = typeof import("@/components/features/wiki/editor/page-editor.tsx").WikiPageEditor;

let loadedEditor: PageEditor | null = null;

/** Gets the editor ready, so a page can open for writing without a loading screen in between. */
export async function loadPageEditor() {
    const { WikiPageEditor } = await import("@/components/features/wiki/editor/page-editor.tsx");
    loadedEditor = WikiPageEditor;
    return { default: WikiPageEditor };
}

const LazyPageEditor = lazy(loadPageEditor);

/** The page editor, only loaded for people who can write. */
export function WikiPageEditor(props: React.ComponentProps<PageEditor>) {
    // Chosen once: changing it later would start the editor over.
    const [Editor] = useState(() => loadedEditor ?? LazyPageEditor);

    return (
        <Suspense fallback={<WikiArticleDetailSkeleton />}>
            <Editor {...props} />
        </Suspense>
    );
}
