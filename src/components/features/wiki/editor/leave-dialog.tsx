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

interface LeaveDialogProps {
    open: boolean;
    /** Whether the writing is safe in this browser. */
    isKept: boolean;
    onStay: () => void;
    onLeave: () => void;
    onDiscard: () => void;
}

/** Asks before leaving a page with writing on it that isn't saved. */
export function LeaveDialog({ open, isKept, onStay, onLeave, onDiscard }: LeaveDialogProps) {
    return (
        <AlertDialog open={open} onOpenChange={(next) => !next && onStay()}>
            <AlertDialogContent>
                <AlertDialogHeader>
                    <AlertDialogTitle className="font-almendra text-2xl leading-tight font-normal [word-spacing:0.1em]">Leave without saving?</AlertDialogTitle>
                    <AlertDialogDescription>
                        {isKept
                            ? "Your writing stays in this browser, so you can pick it up here later. Nobody else sees it until you save."
                            : "This browser couldn't keep your writing, so it will be lost."}
                    </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                    <AlertDialogAction variant="ghost" className="font-normal text-destructive hover:text-destructive sm:mr-auto sm:-ml-3" onClick={onDiscard}>
                        Throw it away
                    </AlertDialogAction>
                    <AlertDialogCancel className="font-normal">Keep writing</AlertDialogCancel>
                    {isKept && (
                        <AlertDialogAction className="font-normal" onClick={onLeave}>
                            Leave for now
                        </AlertDialogAction>
                    )}
                </AlertDialogFooter>
            </AlertDialogContent>
        </AlertDialog>
    );
}
