import type { Value } from "platejs";
import { Plate, PlateContent, usePlateEditor, type PlateEditor } from "platejs/react";

import { TextAlignKit } from "@/components/editor/plugins/align-kit.tsx";
import { BasicBlocksKit } from "@/components/editor/plugins/basic-blocks-kit.tsx";
import { BasicMarksKit } from "@/components/editor/plugins/basic-marks-kit.tsx";
import { CalloutKit } from "@/components/editor/plugins/callout-kit.tsx";
import { CodeBlockKit } from "@/components/editor/plugins/code-block-kit.tsx";
import { CodeDrawingKit } from "@/components/editor/plugins/code-drawing-kit.tsx";
import { ColumnKit } from "@/components/editor/plugins/column-kit.tsx";
import { DateKit } from "@/components/editor/plugins/date-kit.tsx";
import { FontKit } from "@/components/editor/plugins/font-kit.tsx";
import { HeadingIdKit } from "@/components/editor/plugins/heading-id-kit.tsx";
import { LineHeightKit } from "@/components/editor/plugins/line-height-kit.tsx";
import { ListKit } from "@/components/editor/plugins/list-kit.tsx";
import { MediaKit } from "@/components/editor/plugins/media-kit.tsx";
import { SlashKit } from "@/components/editor/plugins/slash-kit.tsx";
import { TableKit } from "@/components/editor/plugins/table-kit.tsx";
import { TocKit } from "@/components/editor/plugins/toc-kit.tsx";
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
    ...ListKit,
    ...TableKit,
    ...LinkKit,
    ...HeadingIdKit,
    ...MediaKit,
    ...CodeBlockKit,
    ...CalloutKit,
    ...ColumnKit,
    ...TocKit,
    ...DateKit,
    ...CodeDrawingKit,
    ...TextAlignKit,
    ...FontKit,
    ...LineHeightKit,
    ...SlashKit,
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
    onValueChange?: () => void;
}

/** A page's text, to read or to write in. It looks the same either way. */
export function WikiPlate({ editor, slug, readOnly = false, placeholder, onValueChange }: WikiPlateProps) {
    return (
        <div data-slot="wiki-plate" className="wiki-plate-view">
            <Plate editor={editor} readOnly={readOnly} onValueChange={onValueChange}>
                <WikiLinkProvider currentSlug={slug}>
                    {!readOnly && (
                        <FixedToolbar className="top-[calc(var(--navbar-height)+var(--editor-bar-height))] z-20 mb-[13px] rounded-lg border bg-card backdrop-blur-none">
                            <FixedToolbarButtons />
                        </FixedToolbar>
                    )}
                    <EditorContainer className="overflow-hidden rounded-xl border-0 bg-transparent p-0 shadow-none" variant="default">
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
