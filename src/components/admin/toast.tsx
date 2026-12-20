import { toast } from "sonner";

import { cn } from "@/lib/utils.ts";
import { toneText, type Tone } from "./tone.ts";

interface AdminToastOptions {
    /** What happened, e.g. "Lantern Road deleted". */
    title: string;
    /** One line, e.g. "You can restore it for 30 days". */
    description?: string;
    icon?: React.ReactNode;
    /** Colours the icon: red for deletes, green for approvals. */
    tone?: Tone;
    /** Puts an Undo button on the toast. */
    onUndo?: () => void;
    /** Any other single action, e.g. { label: "View", onClick }. Ignored when onUndo is set. */
    action?: { label: string; onClick: () => void };
    /** Use Infinity for toasts that need a decision. */
    duration?: number;
}

/** The one toast pattern: icon, what happened, one line, and Undo or one action. */
function adminToast({ title, description, icon, tone = "grey", onUndo, action, duration }: AdminToastOptions) {
    const button = onUndo ? { label: "Undo", onClick: onUndo } : action;
    return toast(title, {
        description,
        duration,
        icon: icon ? <span className={cn("[&_svg]:size-4", toneText[tone])}>{icon}</span> : undefined,
        action: button,
        classNames: {
            toast: "font-sans",
            title: "font-normal",
            description: "text-xs! font-light! text-muted-foreground!",
        },
    });
}

export { adminToast };
export type { AdminToastOptions };
