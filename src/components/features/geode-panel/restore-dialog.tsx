import { useState } from "react";
import { ArrowCounterClockwiseIcon, DatabaseIcon, WarningIcon } from "@phosphor-icons/react";

import { Button } from "@/components/ui/button.tsx";
import { Checkbox } from "@/components/ui/checkbox.tsx";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog.tsx";
import type { Backup } from "@/components/features/geode-panel/types";

interface RestoreDialogProps {
    backup: Backup;
    onClose: () => void;
    onRestore: () => void;
}

/** Asks before the world is replaced by a backup. Show it for one backup at a time, so its box starts unticked. */
export function RestoreDialog({ backup, onClose, onRestore }: RestoreDialogProps) {
    const [understood, setUnderstood] = useState(false);

    return (
        <Dialog open onOpenChange={(open) => !open && onClose()}>
            <DialogContent className="max-w-sm">
                <DialogHeader>
                    <DialogTitle>Restore Backup</DialogTitle>
                    <DialogDescription className="sr-only">
                        Confirm world backup restoration
                    </DialogDescription>
                </DialogHeader>

                {/* Selected backup chip */}
                <div className="flex items-center gap-2 bg-muted/60 border border-border rounded-lg px-3 py-2 font-mono text-xs text-foreground">
                    <DatabaseIcon size={12} className="text-muted-foreground flex-shrink-0" />
                    <span className="truncate">{backup.name}</span>
                </div>

                {/* Warning box */}
                <div className="bg-warning/8 border border-warning/20 rounded-lg p-3 space-y-2">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-warning">
                        <WarningIcon size={13} weight="fill" />
                        Destructive action
                    </div>
                    <ul className="space-y-1 pl-4 list-disc">
                        <li className="text-xs text-muted-foreground">
                            All world progress since this backup will be permanently erased.
                        </li>
                        <li className="text-xs text-muted-foreground">
                            A safety backup of the current state is created before restoring.
                        </li>
                        <li className="text-xs text-muted-foreground">
                            The server will be briefly unavailable during the process.
                        </li>
                    </ul>
                </div>

                {/* Checkbox */}
                <div className="flex items-start gap-2.5">
                    <Checkbox
                        id="confirm-restore"
                        checked={understood}
                        onCheckedChange={(v) => setUnderstood(!!v)}
                        className="mt-0.5"
                    />
                    <label
                        htmlFor="confirm-restore"
                        className="text-xs text-muted-foreground leading-relaxed cursor-pointer"
                    >
                        I understand this will replace the current world and cannot be undone.
                    </label>
                </div>

                <DialogFooter>
                    <Button
                        variant="outline"
                        size="sm"
                        onClick={onClose}
                    >
                        Cancel
                    </Button>
                    <Button
                        variant="destructive"
                        size="sm"
                        disabled={!understood}
                        onClick={onRestore}
                    >
                        <ArrowCounterClockwiseIcon size={13} className="mr-1" />
                        Restore Backup
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
