import { NodeApi } from "platejs";
import { PlateElement, useEditorRef, useReadOnly, type PlateElementProps } from "platejs/react";
import { PlusIcon } from "@phosphor-icons/react";

import { addRow, type RowElement } from "@/components/features/wiki/blocks/labelled-rows.ts";
import { RowLabel } from "@/components/features/wiki/blocks/row-label.tsx";
import { hasContent } from "@/components/features/wiki/lib/page-content.ts";
import { Button } from "@/components/ui/button.tsx";
import { MediaToolbar } from "@/components/ui/media-toolbar.tsx";

/** What happened when, from top to bottom. */
export function TimelineBlock(props: PlateElementProps) {
    const editor = useEditorRef();
    const readOnly = useReadOnly();
    if (readOnly && !hasContent([props.element])) return <PlateElement {...props} className="hidden" />;

    return (
        <MediaToolbar
            hasCaption={false}
            actions={
                <Button size="sm" variant="ghost" onClick={() => addRow(editor, editor.api.findPath(props.element)!)}>
                    <PlusIcon />
                    Add a moment
                </Button>
            }
        >
            <PlateElement {...props} className="py-2.5" />
        </MediaToolbar>
    );
}

/** The date is beside the line, or above the text where there is no room for that. */
export function TimelineEntry(props: PlateElementProps<RowElement>) {
    const readOnly = useReadOnly();
    const { element } = props;
    const isEmpty = !NodeApi.string(element);
    if (readOnly && isEmpty && !element.label) return <PlateElement {...props} className="hidden" />;

    return (
        <PlateElement
            {...props}
            className="group/entry relative pb-4 pl-6 last:pb-0 sm:pl-42"
        >
            <span
                aria-hidden
                contentEditable={false}
                className="absolute top-3 -bottom-3 left-[4px] w-px bg-foreground/20 group-last/entry:hidden sm:left-[9.25rem]"
            />
            <span
                aria-hidden
                contentEditable={false}
                className="absolute top-2 left-0 size-[9px] rounded-full border-2 border-foreground/50 bg-background sm:left-[9rem]"
            />
            <RowLabel
                row={element}
                name="When"
                placeholder="When"
                className="font-almendra text-lg leading-snug text-muted-foreground [word-spacing:0.1em] sm:absolute sm:top-0 sm:left-0 sm:w-34"
            />
            <div data-hint={!readOnly && isEmpty ? "What happened" : undefined}>{props.children}</div>
        </PlateElement>
    );
}
