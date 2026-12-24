import { ArrowUUpLeftIcon, ArrowUUpRightIcon, CircleNotchIcon } from "@phosphor-icons/react";

import { useEditor } from "@/components/features/map/editor/editor-context.ts";
import { EDITOR_MODES } from "@/components/features/map/editor/editor-modes.tsx";
import { EditorButton, EditorPanel } from "@/components/features/map/editor/editor-parts.tsx";

/** The modes, and under them what the current one can do. */
export function EditorDock() {
    const editor = useEditor();
    const { mode, setMode } = editor;
    const { Hint, Choices } = mode;

    return (
        <>
            <EditorPanel role="group" aria-label="Mode">
                {EDITOR_MODES.map(({ id, label, icon: ModeIcon, comingSoon }) => (
                    <EditorButton
                        key={id}
                        aria-pressed={mode.id === id}
                        comingSoon={comingSoon}
                        onClick={() => setMode(id)}
                        aria-label={label}
                        title={label}
                        className="h-9 w-[50px] gap-1.5 px-2.5 @5xl:w-auto"
                    >
                        <ModeIcon weight="bold" className="size-4" />
                        <span className="hidden @5xl:inline">{label}</span>
                    </EditorButton>
                ))}
            </EditorPanel>
            {Hint && !mode.hasPanel?.(editor) && (
                <EditorPanel className="max-w-full flex-wrap items-center">
                    {Choices && <Choices />}
                    <p className="flex min-h-9 items-center px-2 text-xs leading-4 text-white/80">
                        <Hint />
                    </p>
                </EditorPanel>
            )}
        </>
    );
}

/** Undo and redo, in the corner. */
export function HistoryPanel() {
    const { undo, redo, saving, dialog, takeBack, doAgain } = useEditor();

    return (
        <EditorPanel role="group" aria-label="History" className="flex-col @3xl:flex-row">
            <EditorButton size="icon" disabled={!undo || !!dialog} onClick={takeBack} aria-label="Undo" title={undo ? `Undo: ${undo}` : "Undo"}>
                {saving ? <CircleNotchIcon weight="bold" className="animate-spin" /> : <ArrowUUpLeftIcon weight="bold" />}
            </EditorButton>
            <EditorButton size="icon" disabled={!redo || !!dialog} onClick={doAgain} aria-label="Redo" title={redo ? `Redo: ${redo}` : "Redo"}>
                <ArrowUUpRightIcon weight="bold" />
            </EditorButton>
            <span role="status" className="sr-only">
                {saving && "Saving"}
            </span>
        </EditorPanel>
    );
}
