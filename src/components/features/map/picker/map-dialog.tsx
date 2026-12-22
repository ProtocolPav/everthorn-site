import { Suspense, type ReactNode } from "react";
import { MapTrifoldIcon, SpinnerIcon } from "@phosphor-icons/react";

import { Button } from "@/components/ui/button.tsx";
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from "@/components/ui/dialog.tsx";
import { cn } from "@/lib/utils.ts";

/** Opens the map from a CoordinateInput's addon slot. */
export function MapButton({ className, ...props }: Omit<React.ComponentProps<typeof Button>, "size">) {
    return (
        <Button
            variant="ghost"
            type="button"
            title="Pick on the map"
            className={cn("h-full gap-1.5 rounded-none text-muted-foreground hover:text-foreground px-3", className)}
            {...props}
        >
            <MapTrifoldIcon className="size-4" />
            Map
        </Button>
    );
}

interface MapDialogProps {
    trigger: ReactNode;
    open: boolean;
    onOpenChange: (open: boolean) => void;
    /** Return `true` when Esc did something else than closing. */
    onEscape?: () => boolean;
    /** There's something to lose, so only a button closes it. */
    hasChanges?: boolean;
    /** The map, loaded with `lazy`. */
    children: ReactNode;
}

/** The full map in a dialog, almost as large as the screen. */
export function MapDialog({ trigger, open, onOpenChange, onEscape, hasChanges, children }: MapDialogProps) {
    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogTrigger asChild>{trigger}</DialogTrigger>
            <DialogContent
                showCloseButton={false}
                aria-describedby={undefined}
                className="h-[calc(100dvh-2rem)] overflow-hidden p-0 sm:max-w-[min(90rem,calc(100%-2rem))]"
                onEscapeKeyDown={(event) => {
                    // Esc in the search is about the search
                    const isSearch = event.target instanceof Element && event.target.closest("[data-slot=map-search]");
                    if (isSearch || onEscape?.() || hasChanges) event.preventDefault();
                }}
                onInteractOutside={(event) => {
                    if (hasChanges) event.preventDefault();
                }}
            >
                <Suspense
                    fallback={
                        <div className="flex h-full items-center justify-center text-muted-foreground">
                            <DialogTitle className="sr-only">Loading the map</DialogTitle>
                            <SpinnerIcon className="animate-spin" />
                        </div>
                    }
                >
                    {children}
                </Suspense>
            </DialogContent>
        </Dialog>
    );
}
