import { FoldedContents, PageContents } from "@/components/features/wiki/page/contents.tsx";
import { cn } from "@/lib/utils.ts";
import { hasOwnContents, pageContents } from "@/components/features/wiki/lib/contents.ts";

/** Fewer headings than this can be found without a list. */
const MIN_HEADINGS = 2;

interface ArticleColumnsProps {
    /** The page's text, for the list of its headings. */
    content: unknown;
    /** What stands beside the text, under the contents. */
    side?: React.ReactNode;
    /** Leaves room for the formatting toolbar, which goes across both columns. */
    isWriting?: boolean;
    children: React.ReactNode;
}

/**
 * A wiki page's text with a column beside it. Reading and writing share it, so
 * the text is as wide in both. Below `lg` there's one column, with the contents
 * folded up above the text, unless the writer put them in the text already.
 */
export function ArticleColumns({ content, side, isWriting = false, children }: ArticleColumnsProps) {
    const items = pageContents(content);
    const hasContents = items.length >= MIN_HEADINGS;

    return (
        <div className="mx-auto grid max-w-5xl lg:grid-cols-[minmax(0,1fr)_18rem] lg:gap-14">
            <div className="min-w-0">
                {hasContents && !hasOwnContents(content) && <FoldedContents items={items} className="mb-3 lg:hidden" />}
                {children}
            </div>
            <aside
                className={cn(
                    "top-(--side-top) max-h-[calc(100dvh-var(--side-top)-1.5rem)] self-start overflow-y-auto pt-4 pb-1 max-lg:hidden lg:sticky",
                    isWriting
                        ? "mt-[59px] [--side-top:calc(var(--navbar-height)+var(--editor-bar-height)+3.75rem)]"
                        : "[--side-top:calc(var(--navbar-height)+1.5rem)]",
                )}
            >
                <div className="flex flex-col gap-8">
                    {hasContents && <PageContents items={items} />}
                    {side}
                </div>
            </aside>
        </div>
    );
}
