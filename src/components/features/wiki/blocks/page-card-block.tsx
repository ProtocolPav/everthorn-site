import type { TElement } from "platejs";
import { PlateElement, useEditorRef, useFocused, useReadOnly, useSelected, type PlateElementProps } from "platejs/react";
import { CardsIcon } from "@phosphor-icons/react";

import { useGetWikiPageV1GuildsMeWikiSlugGet } from "@/api/nexuscore/wiki-pages/wiki-pages.ts";
import { PagePicker } from "@/components/features/wiki/blocks/page-picker.tsx";
import { ToolbarChoice } from "@/components/features/wiki/blocks/toolbar-choice.tsx";
import { PageCard, type PageCardSize } from "@/components/features/wiki/page-card.tsx";
import { AddBlockCard } from "@/components/ui/add-block-card.tsx";
import { Button } from "@/components/ui/button.tsx";
import { MediaToolbar } from "@/components/ui/media-toolbar.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { cn } from "@/lib/utils.ts";

interface PageCardElement extends TElement {
    slug?: string;
    size?: PageCardSize;
}

const SIZES: { value: PageCardSize; label: string }[] = [
    { value: "small", label: "Small" },
    { value: "normal", label: "Normal" },
    { value: "wide", label: "Wide" },
];

const LOADING: Record<PageCardSize, string> = {
    small: "h-[66px]",
    normal: "mx-auto aspect-4/3 max-w-80",
    wide: "h-44",
};

/** A card of another page. It's looked up each time, so it changes along with that page. */
export function PageCardBlock(props: PlateElementProps<PageCardElement>) {
    const { slug = "", size = "normal" } = props.element;
    const editor = useEditorRef();
    const readOnly = useReadOnly();
    const isSelected = useSelected();
    const isFocused = useFocused();
    const { data: article, isLoading } = useGetWikiPageV1GuildsMeWikiSlugGet(slug, { query: { enabled: !!slug, retry: 1 } });
    const change = (part: Partial<PageCardElement>) => editor.tf.setNodes<PageCardElement>(part, { at: editor.api.findPath(props.element) });

    if (!article && !isLoading) {
        // Nothing chosen yet, or the page was deleted since
        if (readOnly) return <PlateElement {...props} className="hidden" />;
        return (
            <PlateElement {...props} className="py-2.5">
                <div contentEditable={false} className="select-none">
                    <AddBlockCard
                        element={props.element}
                        icon={<CardsIcon />}
                        title={slug ? "The page on this card can't be found. Choose another one" : "Choose a page for the card"}
                    >
                        <PagePicker onPick={(page) => change({ slug: page.slug })} />
                    </AddBlockCard>
                </div>
                {props.children}
            </PlateElement>
        );
    }

    return (
        <MediaToolbar
            hasCaption={false}
            actions={
                <>
                    <ToolbarChoice label="Size" options={SIZES} value={size} onChange={(next) => change({ size: next })} />
                    <Button size="sm" variant="ghost" onClick={() => change({ slug: undefined })}>
                        Change page
                    </Button>
                </>
            }
        >
            <PlateElement {...props} className="py-2.5">
                <div contentEditable={false} className="select-none">
                    <div
                        className={cn(
                            "rounded-xl font-normal whitespace-normal",
                            size === "normal" && "mx-auto max-w-80",
                            // While writing, a click selects the card instead of opening the page
                            !readOnly && "[&_a]:pointer-events-none",
                            !readOnly && isSelected && isFocused && "ring-2 ring-ring ring-offset-2 ring-offset-background",
                        )}
                    >
                        {article ? <PageCard article={article} size={size} /> : <Skeleton className={cn("rounded-xl", LOADING[size])} />}
                    </div>
                </div>
                {props.children}
            </PlateElement>
        </MediaToolbar>
    );
}
