import { useState } from "react";
import { StopCircleIcon, WarningIcon } from "@phosphor-icons/react";

import { Checkbox } from "@/components/ui/checkbox.tsx";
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

interface ForceKillDialogProps {
    onConfirm: () => void;
    /** What opens it, with an AlertDialogTrigger in it. Leave it out and use `open` to open it from a menu. */
    children?: React.ReactNode;
    open?: boolean;
    onOpenChange?: (open: boolean) => void;
}

/** Asks twice before the server is killed: that it can lose data, and that someone can check the world after. */
function ForceKillDialog({ onConfirm, children, open, onOpenChange }: ForceKillDialogProps) {
    const [confirmed1, setConfirmed1] = useState(false);
    const [confirmed2, setConfirmed2] = useState(false);

    return (
        <AlertDialog open={open} onOpenChange={onOpenChange}>
            {children}

            <AlertDialogContent className="max-w-sm">
                <AlertDialogHeader>
                    <AlertDialogTitle>Force Kill Server</AlertDialogTitle>
                    <AlertDialogDescription className="sr-only">
                        Confirm force killing the server process
                    </AlertDialogDescription>
                </AlertDialogHeader>

                {/* Warning box */}
                <div className="bg-destructive/8 border border-destructive/20 rounded-lg p-3 space-y-2">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-destructive">
                        <WarningIcon size={13} weight="fill" />
                        Destructive action
                    </div>
                    <ul className="space-y-1 pl-4 list-disc">
                        <li className="text-xs text-muted-foreground">
                            The server will be forcefully shut down, bypassing the normal graceful shutdown process.
                        </li>
                        <li className="text-xs text-muted-foreground">
                            Active player sessions will be disconnected without saving.
                        </li>
                        <li className="text-xs text-muted-foreground">
                            Unsaved world data and in-progress chunk writes may be corrupted.
                        </li>
                        <li className="text-xs text-muted-foreground">
                            You should check the world for corruption after restarting.
                        </li>
                        <li className="text-xs text-zinc-400 font-extrabold">
                            Only use this if the server is unresponsive and a graceful Stop has already failed.
                        </li>
                    </ul>
                </div>

                <div className="flex items-start gap-2.5">
                    <Checkbox
                        id="confirm-kill"
                        checked={confirmed1}
                        onCheckedChange={(v) => setConfirmed1(!!v)}
                        className="mt-0.5"
                    />
                    <label
                        htmlFor="confirm-kill"
                        className="text-xs text-muted-foreground leading-relaxed cursor-pointer"
                    >
                        I understand this will forcefully terminate the server and may cause data loss.
                    </label>
                </div>

                <div className="flex items-start gap-2.5">
                    <Checkbox
                        id="confirm-availability"
                        checked={confirmed2}
                        onCheckedChange={(v) => setConfirmed2(!!v)}
                        className="mt-0.5"
                    />
                    <label
                        htmlFor="confirm-availability"
                        className="text-xs text-muted-foreground leading-relaxed cursor-pointer"
                    >
                        I am able to get on and check the world for any possible corruption
                    </label>
                </div>

                <AlertDialogFooter>
                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                    <AlertDialogAction
                        className="bg-red-600 hover:bg-red-700 dark:bg-red-700 dark:hover:bg-red-600 text-white"
                        disabled={!(confirmed1 && confirmed2)}
                        onClick={onConfirm}
                    >
                        <StopCircleIcon size={13} weight="fill" />
                        Force Kill
                    </AlertDialogAction>
                </AlertDialogFooter>
            </AlertDialogContent>
        </AlertDialog>
    );
}

export { ForceKillDialog };
