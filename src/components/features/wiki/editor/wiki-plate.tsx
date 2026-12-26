import type { Value } from "platejs";
import { Plate, PlateContent, usePlateEditor, type PlateEditor } from "platejs/react";

import { TextAlignKit } from "@/components/editor/plugins/align-kit.tsx";
import { BasicBlocksKit } from "@/components/editor/plugins/basic-blocks-kit.tsx";
import { BasicMarksKit } from "@/components/editor/plugins/basic-marks-kit.tsx";
import { BlockMoveKit } from "@/components/editor/plugins/block-move-kit.tsx";
import { CalloutKit } from "@/components/editor/plugins/callout-kit.tsx";
import { CodeBlockKit } from "@/components/editor/plugins/code-block-kit.tsx";
import { CodeDrawingKit } from "@/components/editor/plugins/code-drawing-kit.tsx";
import { ColumnKit } from "@/components/editor/plugins/column-kit.tsx";
import { DateKit } from "@/components/editor/plugins/date-kit.tsx";
import { FontKit } from "@/components/editor/plugins/font-kit.tsx";
import { BlockIdKit } from "@/components/editor/plugins/block-id-kit.tsx";
import { GalleryKit } from "@/components/editor/plugins/gallery-kit.tsx";
import { HintKit } from "@/components/editor/plugins/hint-kit.tsx";
import { LineHeightKit } from "@/components/editor/plugins/line-height-kit.tsx";
import { ListKit } from "@/components/editor/plugins/list-kit.tsx";
import { MediaKit } from "@/components/editor/plugins/media-kit.tsx";
import { slashKit } from "@/components/editor/plugins/slash-kit.tsx";
import { TableKit } from "@/components/editor/plugins/table-kit.tsx";
import { TocKit } from "@/components/editor/plugins/toc-kit.tsx";
import { ToggleKit } from "@/components/editor/plugins/toggle-kit.tsx";
import { WIKI_BLOCKS, WikiBlocksKit, WITHOUT_MENU } from "@/components/features/wiki/blocks/wiki-blocks-kit.tsx";
import { WikiLinkProvider } from "@/components/features/wiki/editor/wiki-link-context.tsx";
import { LinkKit } from "@/components/features/wiki/editor/wiki-link-kit.tsx";
import { EditorContainer } from "@/components/ui/editor.tsx";
import { FixedToolbar } from "@/components/ui/fixed-toolbar.tsx";
import { FixedToolbarButtons } from "@/components/ui/fixed-toolbar-buttons.tsx";
import { FloatingToolbar } from "@/components/ui/floating-toolbar.tsx";
import { FloatingToolbarButtons } from "@/components/ui/floating-toolbar-buttons.tsx";
import { cn } from "@/lib/utils.ts";

const PLUGINS = [
    ...BasicBlocksKit,
    ...BasicMarksKit,
    ...HintKit,
    ...ListKit,
    ...ToggleKit,
    ...TableKit,
    ...LinkKit,
    ...BlockIdKit,
    ...MediaKit,
    ...GalleryKit,
    ...CodeBlockKit,
    ...CalloutKit,
    ...ColumnKit,
    ...TocKit,
    ...DateKit,
    ...CodeDrawingKit,
    ...TextAlignKit,
    ...FontKit,
    ...LineHeightKit,
    ...WikiBlocksKit,
    ...slashKit([WIKI_BLOCKS], WITHOUT_MENU),
    ...BlockMoveKit,
];

/** An editor that knows every block a wiki page can have. */
export function useWikiPlate(value: Value) {
    return usePlateEditor({ value, plugins: PLUGINS });
}

interface WikiPlateProps {
    editor: PlateEditor | null;
    /** The page's link, so its headings can be linked to. */
    slug: string | null;
    readOnly?: boolean;
    placeholder?: string;
    /** Shown under the first line of a blank page. */
    starters?: React.ReactNode;
    onValueChange?: () => void;
}

/** What sticks to the top of the page, so a heading that is jumped to ends up under it. */
const HEADING_ROOM = {
    reading: "[&_:is(h1,h2,h3)]:scroll-mt-[calc(var(--navbar-height)+1.5rem)]",
    writing: "[&_:is(h1,h2,h3)]:scroll-mt-[calc(var(--navbar-height)+var(--editor-bar-height)+4.5rem)]",
};

/** A page's text, to read or to write in. It looks the same either way. */
export function WikiPlate({ editor, slug, readOnly = false, placeholder, starters, onValueChange }: WikiPlateProps) {
    return (
        <div data-slot="wiki-plate" className={cn("wiki-plate-view", readOnly ? HEADING_ROOM.reading : HEADING_ROOM.writing)}>
            <Plate editor={editor} readOnly={readOnly} onValueChange={onValueChange}>
                <WikiLinkProvider currentSlug={slug}>
                    {/* As wide as the page from `lg` up, so past the text and the column beside it (`ArticleColumns`). */}
                    {!readOnly && (
                        <FixedToolbar className="top-[calc(var(--navbar-height)+var(--editor-bar-height))] z-20 mb-[13px] rounded-lg border bg-card backdrop-blur-none lg:w-[calc(100%+21.5rem)]">
                            <FixedToolbarButtons />
                        </FixedToolbar>
                    )}
                    {/* The room around the text sticks out, so the text itself lines up with the title. */}
                    <EditorContainer className="-mx-4 w-auto overflow-hidden md:-mx-6 rounded-xl border-0 bg-transparent p-0 shadow-none" variant="default">
                        <PlateContent
                            className={cn(
                                "px-4 py-4 text-[0.9375rem] leading-[1.55] font-light break-words whitespace-break-spaces focus:outline-none md:px-6",
                                // Room to click in on a page that is still empty.
                                !readOnly && "min-h-[45vh]",
                            )}
                            placeholder={placeholder}
                            readOnly={readOnly}
                            disableDefaultStyles
                        />
                        {starters && <div className="absolute inset-x-4 top-20 sm:top-16 md:inset-x-6">{starters}</div>}
                        {!readOnly && (
                            <FloatingToolbar className="wiki-editor-toolbar">
                                <FloatingToolbarButtons />
                            </FloatingToolbar>
                        )}
                    </EditorContainer>
                </WikiLinkProvider>
            </Plate>
        </div>
    );
}
