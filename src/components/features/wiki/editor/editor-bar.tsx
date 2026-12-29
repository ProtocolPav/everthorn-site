import { ArrowLeftIcon, CheckIcon, SpinnerIcon, WarningCircleIcon } from "@phosphor-icons/react";

import { cn } from "@/lib/utils.ts";

export type WritingState = "untouched" | "saving" | "saved" | "kept" | "keeping" | "failed" | "not-kept";

const STATES: Record<Exclude<WritingState, "untouched">, { long: string; short: string; icon?: typeof CheckIcon; isProblem?: boolean }> = {
    saving: { long: "Saving", short: "Saving", icon: SpinnerIcon },
    saved: { long: "Draft saved", short: "Saved", icon: CheckIcon },
    keeping: { long: "Not saved yet", short: "Not saved" },
    kept: { long: "Not saved yet, kept in this browser", short: "Not saved" },
    failed: { long: "Couldn't save, still kept in this browser", short: "Not saved", icon: WarningCircleIcon, isProblem: true },
    "not-kept": { long: "Not saved. This browser can't keep it for you", short: "Not saved", icon: WarningCircleIcon, isProblem: true },
};

interface EditorBarProps {
    backLabel: string;
    onBack: () => void;
    state: WritingState;
    /** The buttons to save and publish. */
    children: React.ReactNode;
}

/** Stays at the top while writing: the way back, whether the writing is saved, and the buttons for it. */
export function EditorBar({ backLabel, onBack, state, children }: EditorBarProps) {
    const status = state === "untouched" ? null : STATES[state];
    const Icon = status?.icon;

    return (
        <div
            data-slot="wiki-editor-bar"
            // The part above it covers the cover behind the site header, so the bar and the header stand on one surface.
            className="sticky top-(--navbar-height) z-30 h-(--editor-bar-height) border-b bg-background px-3 before:absolute before:inset-x-0 before:bottom-full before:h-(--navbar-space) before:bg-background md:px-8"
        >
            <div className="mx-auto flex h-full max-w-5xl items-center gap-2 sm:gap-4">
                <button
                    type="button"
                    onClick={onBack}
                    aria-label={backLabel}
                    className="-ml-2 inline-flex h-10 shrink-0 cursor-pointer items-center gap-2 rounded-md px-2 text-sm text-muted-foreground transition-colors outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/60"
                >
                    <ArrowLeftIcon className="size-4 max-sm:size-5" />
                    <span className="max-sm:hidden">{backLabel}</span>
                </button>
                <p role="status" className={cn("flex min-w-0 items-center gap-1.5 text-[13px]", status?.isProblem ? "text-destructive" : "text-muted-foreground")}>
                    {Icon && <Icon className={cn("size-4 shrink-0", state === "saving" && "animate-spin")} />}
                    <span className="truncate md:hidden">{status?.short}</span>
                    <span className="truncate max-md:hidden">{status?.long}</span>
                </p>
                <div className="ml-auto flex shrink-0 items-center gap-2">{children}</div>
            </div>
        </div>
    );
}
