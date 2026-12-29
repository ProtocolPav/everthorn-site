import { useEffect, useRef } from "react";
import { NodeApi } from "platejs";
import { useEditorRef, useReadOnly } from "platejs/react";

import { GrowingTextarea } from "@/components/common/growing-textarea.tsx";
import { removeRow, takesFocus, type RowElement } from "@/components/features/wiki/blocks/labelled-rows.ts";
import { NotText } from "@/components/features/wiki/blocks/not-text.tsx";
import { oneLine } from "@/components/features/wiki/lib/page-draft.ts";

interface RowLabelProps {
    row: RowElement;
    /** What it is, for people who can't see it. */
    name: string;
    placeholder: string;
    className?: string;
}

/** The label of a fact or the date in a timeline. Writers type it in its place. */
export function RowLabel({ row, name, placeholder, className }: RowLabelProps) {
    const editor = useEditorRef();
    const readOnly = useReadOnly();
    const label = row.label ?? "";
    const field = useRef<HTMLTextAreaElement>(null);

    useEffect(() => {
        if (takesFocus(editor.api.findPath(row))) field.current?.focus();
        // Only when the line appears.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    if (readOnly) return <div className={className}>{label}</div>;

    const goToText = () => {
        const path = editor.api.findPath(row);
        if (!path) return;
        editor.tf.select(editor.api.end(path)!);
        editor.tf.focus();
    };

    return (
        <NotText className={className}>
            <GrowingTextarea
                ref={field}
                aria-label={name}
                placeholder={placeholder}
                value={label}
                maxLength={80}
                className="-mx-2 text-inherit"
                onChange={(event) => editor.tf.setNodes<RowElement>({ label: oneLine(event.target.value) }, { at: editor.api.findPath(row) })}
                onKeyDown={(event) => {
                    if (event.key === "Enter" || (event.key === "Tab" && !event.shiftKey)) {
                        event.preventDefault();
                        goToText();
                    } else if (event.key === "Backspace" && !label && !NodeApi.string(row)) {
                        event.preventDefault();
                        const path = editor.api.findPath(row);
                        if (!path) return;
                        removeRow(editor, path);
                        editor.tf.focus();
                    }
                }}
            />
        </NotText>
    );
}
