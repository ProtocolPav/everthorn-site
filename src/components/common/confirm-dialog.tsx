import { useState } from "react";
import { WarningIcon } from "@phosphor-icons/react";

import { cn } from "@/lib/utils.ts";
import { Input } from "@/components/ui/input.tsx";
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

interface ConfirmDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    /** Names the thing, e.g. "Delete Lantern Road?". */
    title: string;
    description: string;
    /** What happens, one short line each. */
    consequences?: string[];
    /** Names the action, e.g. "End quest". */
    confirmLabel: string;
    onConfirm: () => void;
    destructive?: boolean;
    /** For things with history: the user types this (usually the name) to confirm. */
    confirmText?: string;
    /** Shown in the tile next to the title. Defaults to a warning sign when destructive. */
    icon?: React.ReactNode;
    cancelLabel?: string;
}

/**
 * Asks before an action that is hard to take back. Follow it with a toast
 * that offers Undo where the API allows it.
 */
function ConfirmDialog({
    open,
    onOpenChange,
    title,
    description,
    consequences,
    confirmLabel,
    onConfirm,
    destructive = false,
    confirmText,
    icon,
    cancelLabel = "Cancel",
}: ConfirmDialogProps) {
    const [typed, setTyped] = useState("");
    const blocked = confirmText !== undefined && typed.trim() !== confirmText;
    const tile = icon ?? (destructive ? <WarningIcon /> : null);

    function handleOpenChange(next: boolean) {
        if (!next) setTyped("");
        onOpenChange(next);
    }

    return (
        <AlertDialog open={open} onOpenChange={handleOpenChange}>
            <AlertDialogContent data-slot="confirm-dialog" className="gap-5 rounded-xl border-0 bg-card sm:max-w-md">
                <AlertDialogHeader className="flex items-start gap-3 text-left">
                    {tile && (
                        <span
                            className={cn(
                                "grid size-9 shrink-0 place-items-center rounded-lg [&_svg]:size-4",
                                destructive ? "bg-red-500/10 text-red-500" : "bg-muted text-foreground",
                            )}
                        >
                            {tile}
                        </span>
                    )}
                    <div className="grid min-w-0 gap-1">
                        <AlertDialogTitle className="text-base font-bold">{title}</AlertDialogTitle>
                        <AlertDialogDescription className="font-light">{description}</AlertDialogDescription>
                    </div>
                </AlertDialogHeader>

                {consequences && consequences.length > 0 && (
                    <ul data-slot="confirm-dialog-consequences" className="grid gap-1.5 rounded-xl bg-row px-3 py-2.5 text-sm font-light">
                        {consequences.map((line) => (
                            <li key={line} className="flex gap-2">
                                <span className="mt-2 size-1 shrink-0 rounded-full bg-muted-foreground" />
                                {line}
                            </li>
                        ))}
                    </ul>
                )}

                {confirmText !== undefined && (
                    <label className="grid gap-1.5 text-xs font-light text-muted-foreground">
                        <span>
                            Type <span className="font-bold text-foreground">{confirmText}</span> to confirm
                        </span>
                        <Input value={typed} onChange={(event) => setTyped(event.target.value)} autoComplete="off" />
                    </label>
                )}

                <AlertDialogFooter>
                    <AlertDialogCancel variant="ghost">{cancelLabel}</AlertDialogCancel>
                    <AlertDialogAction
                        variant={destructive ? "destructive" : "default"}
                        disabled={blocked}
                        onClick={onConfirm}
                    >
                        {confirmLabel}
                    </AlertDialogAction>
                </AlertDialogFooter>
            </AlertDialogContent>
        </AlertDialog>
    );
}

export { ConfirmDialog };
