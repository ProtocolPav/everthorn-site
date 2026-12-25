import { useState } from "react";
import { BookOpenIcon, PencilSimpleIcon } from "@phosphor-icons/react";
import { AnimatePresence, motion } from "motion/react";

import type { PageOut } from "@/api/nexuscore/model";
import { WikiPlate, useWikiPlate } from "@/components/features/wiki/editor/wiki-plate.tsx";
import { hasContent, pageContent } from "@/components/features/wiki/lib/page-content.ts";
import { Button } from "@/components/ui/button.tsx";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty.tsx";
import { useScrollVisibility } from "@/hooks/use-scroll-visibility.ts";

function EditButton({ onClick }: { onClick: () => void }) {
    const isVisible = useScrollVisibility(80);

    return (
        <div className="pointer-events-none fixed inset-x-0 bottom-0 z-30 flex justify-center px-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
            <AnimatePresence>
                {isVisible && (
                    <motion.div
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: 10 }}
                        transition={{ duration: 0.22, ease: [0.25, 0.1, 0.25, 1] }}
                        className="pointer-events-auto"
                    >
                        <Button onClick={onClick} className="h-10 px-5 font-normal shadow-lg">
                            <PencilSimpleIcon weight="bold" />
                            Edit page
                        </Button>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
}

/** The text of a wiki page. Give it a new `key` when the page is saved, because the text is read once. */
export function WikiArticleContent({ article, onEdit }: { article: PageOut; /** Only for people who can edit the page. */ onEdit?: () => void }) {
    const [content] = useState(() => pageContent(article));
    const editor = useWikiPlate(content);

    if (!hasContent(content)) {
        return (
            <Empty className="mt-4 rounded-2xl border border-dashed border-border/60 bg-muted/10 py-10 md:py-16">
                <EmptyHeader>
                    <EmptyMedia variant="icon" className="bg-amber-500/10 text-amber-700 dark:text-amber-300">
                        <BookOpenIcon weight="duotone" />
                    </EmptyMedia>
                    <EmptyTitle className="font-almendra text-xl">This page is empty</EmptyTitle>
                    <EmptyDescription className="max-w-md">Nothing's been written here yet. Start the first draft whenever you're ready.</EmptyDescription>
                </EmptyHeader>
                {onEdit && (
                    <EmptyContent className="mt-4">
                        <Button onClick={onEdit} className="px-5 font-normal">
                            <PencilSimpleIcon weight="bold" />
                            Start writing
                        </Button>
                    </EmptyContent>
                )}
            </Empty>
        );
    }

    return (
        <>
            {onEdit && <EditButton onClick={onEdit} />}
            <WikiPlate editor={editor} slug={article.slug} readOnly />
        </>
    );
}
