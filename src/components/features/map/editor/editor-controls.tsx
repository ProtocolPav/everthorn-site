import { ArrowUUpLeftIcon, ArrowUUpRightIcon } from "@phosphor-icons/react";

import { useEditor } from "@/components/features/map/editor/editor-context.ts";
import { EDITOR_MODES } from "@/components/features/map/editor/editor-modes.tsx";
import { EditorButton } from "@/components/features/map/editor/editor-parts.tsx";

/** The editor's part of the control bar: modes, undo and redo, and what the mode can do. */
export function EditorControls() {
    const { mode, setMode, undo, redo, saving, takeBack, doAgain } = useEditor();
    const { Hint, Choices } = mode;

    return (
        <div data-slot="map-editor-controls" className="flex flex-col gap-1 px-1 pb-1">
            <div role="group" aria-label="Mode" className="grid grid-cols-5 gap-1">
                {EDITOR_MODES.map(({ id, label, icon: ModeIcon, comingSoon }) => (
                    <EditorButton
                        key={id}
                        aria-pressed={mode.id === id}
                        comingSoon={comingSoon}
                        onClick={() => setMode(id)}
                        className="h-12 min-w-0 flex-col gap-1 px-0 text-[11px] has-[>svg]:px-0"
                    >
                        <ModeIcon weight="bold" className="size-4" />
                        {label}
                    </EditorButton>
                ))}
            </div>
            {Choices && <Choices />}
            <div className="flex min-h-8 items-center gap-1">
                <p className="min-w-0 flex-1 px-1 text-xs leading-4 text-white/70">{saving ? "Saving…" : <Hint />}</p>
                <div className="flex gap-1">
                    <EditorButton size="icon-sm" disabled={!undo} onClick={takeBack} aria-label="Undo" title={undo ? `Undo: ${undo}` : "Undo"}>
                        <ArrowUUpLeftIcon weight="bold" />
                    </EditorButton>
                    <EditorButton size="icon-sm" disabled={!redo} onClick={doAgain} aria-label="Redo" title={redo ? `Redo: ${redo}` : "Redo"}>
                        <ArrowUUpRightIcon weight="bold" />
                    </EditorButton>
                </div>
            </div>
        </div>
    );
}
