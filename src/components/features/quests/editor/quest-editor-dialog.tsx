import { createContext, useCallback, useContext, useMemo, useRef, useState } from "react";
import { XIcon } from "@phosphor-icons/react";
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from "@/components/ui/alert-dialog.tsx";
import { Button } from "@/components/ui/button.tsx";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog.tsx";
import { QuestEditorContent, type QuestEditorTarget } from "@/components/features/quests/editor/quest-editor-content.tsx";
import type { QuestOut } from "@/api/nexuscore/model";

interface OpenEditorOptions {
    /** Heading shown above the form, e.g. "Rerun of Frostbite Festival". */
    title?: string;
    onSaved?: (quest: QuestOut) => void;
}

interface QuestEditorContextValue {
    openEditor: (target: QuestEditorTarget, options?: OpenEditorOptions) => void;
}

const QuestEditorContext = createContext<QuestEditorContextValue | null>(null);

interface EditorSession {
    target: QuestEditorTarget;
    options: OpenEditorOptions;
    /** Remounts the form for every open, so a reopened editor starts clean. */
    key: number;
}

function defaultTitle(target: QuestEditorTarget): string {
    if (target.kind === "edit") return "Edit quest";
    if (target.kind === "duplicate") return "Copy quest";
    return "New quest";
}

/**
 * Hosts the quest editor as a near full-screen dialog (a Notion-style peek)
 * so any admin screen can open it without leaving the page.
 */
function QuestEditorProvider({ children }: { children: React.ReactNode }) {
    const [session, setSession] = useState<EditorSession | null>(null);
    const [open, setOpen] = useState(false);
    const [confirmDiscard, setConfirmDiscard] = useState(false);
    const dirty = useRef(false);
    const counter = useRef(0);

    const openEditor = useCallback((target: QuestEditorTarget, options: OpenEditorOptions = {}) => {
        counter.current += 1;
        dirty.current = false;
        setSession({ target, options, key: counter.current });
        setOpen(true);
    }, []);

    const handleDirtyChange = useCallback((value: boolean) => {
        dirty.current = value;
    }, []);

    function requestClose(next: boolean) {
        if (next) return;
        if (dirty.current) {
            setConfirmDiscard(true);
            return;
        }
        setOpen(false);
    }

    function handleSaved(quest: QuestOut) {
        dirty.current = false;
        setOpen(false);
        session?.options.onSaved?.(quest);
    }

    const value = useMemo(() => ({ openEditor }), [openEditor]);
    const title = session ? (session.options.title ?? defaultTitle(session.target)) : "";

    return (
        <QuestEditorContext.Provider value={value}>
            {children}

            <Dialog open={open} onOpenChange={requestClose}>
                <DialogContent
                    showCloseButton={false}
                    className="inset-3 sm:inset-6 top-3 left-3 sm:top-6 sm:left-6 mx-auto flex w-auto max-w-none translate-x-0 translate-y-0 flex-col gap-0 overflow-hidden p-0 sm:max-w-6xl"
                >
                    <div data-slot="quest-editor-header" className="flex h-14 shrink-0 items-center justify-between gap-3 border-b px-4 sm:px-6">
                        <DialogTitle className="truncate text-base font-semibold">{title}</DialogTitle>
                        <DialogDescription className="sr-only">
                            Edit the quest's details, schedule, objectives and rewards. Changes are saved when you press Save.
                        </DialogDescription>
                        <DialogClose asChild>
                            <Button variant="ghost" size="icon-sm" aria-label="Close editor">
                                <XIcon />
                            </Button>
                        </DialogClose>
                    </div>
                    <div data-slot="quest-editor-body" className="flex min-h-0 flex-1 flex-col">
                        {session && (
                            <QuestEditorContent
                                key={session.key}
                                target={session.target}
                                onSaved={handleSaved}
                                onDirtyChange={handleDirtyChange}
                                docked
                            />
                        )}
                    </div>
                </DialogContent>
            </Dialog>

            <AlertDialog open={confirmDiscard} onOpenChange={setConfirmDiscard}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Discard your changes?</AlertDialogTitle>
                        <AlertDialogDescription>
                            You have edits that haven't been saved. Closing the editor throws them away.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Keep editing</AlertDialogCancel>
                        <AlertDialogAction
                            variant="destructive"
                            onClick={() => {
                                dirty.current = false;
                                setOpen(false);
                            }}
                        >
                            Discard
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </QuestEditorContext.Provider>
    );
}

function useQuestEditor(): QuestEditorContextValue {
    const context = useContext(QuestEditorContext);
    if (!context) throw new Error("useQuestEditor must be used inside QuestEditorProvider");
    return context;
}

export { QuestEditorProvider, useQuestEditor };
export type { OpenEditorOptions };
