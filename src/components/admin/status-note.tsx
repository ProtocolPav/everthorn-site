import { cn } from "@/lib/utils.ts";
import { toneText, type Tone } from "./tone.ts";

const noteTint = {
    green: "bg-green-500/10",
    red: "bg-red-500/10",
    amber: "bg-amber-500/10",
    sky: "bg-sky-500/10",
} satisfies Partial<Record<Tone, string>>;

interface StatusNoteProps extends Omit<React.ComponentProps<"div">, "title"> {
    /** Sky for something going on, green for done, amber for a problem with a fix, red for a failure. */
    tone: keyof typeof noteTint;
    icon: React.ReactNode;
    /** What happened or is happening, e.g. "Installing 2 updates". */
    title: React.ReactNode;
    /** The fix, as a small button. */
    action?: React.ReactNode;
    /** More about it, such as an error message. Scrolls when it's long. */
    children?: React.ReactNode;
}

/** How a longer job is going or went, with room for an explanation. For a few words with a fix, use ProblemNote. */
function StatusNote({ tone, icon, title, action, className, children, ...props }: StatusNoteProps) {
    return (
        <div
            data-slot="status-note"
            data-tone={tone}
            className={cn("flex min-w-0 items-start gap-2 rounded-xl px-3 py-2.5", noteTint[tone], className)}
            {...props}
        >
            <span className={cn("flex h-5 shrink-0 items-center [&_svg]:size-4", toneText[tone])}>{icon}</span>
            <div className="min-w-0 flex-1">
                <p className={cn("text-sm leading-5", toneText[tone])}>{title}</p>
                {children && (
                    <div data-slot="status-note-details" className="max-h-24 overflow-y-auto text-xs leading-4 break-words text-muted-foreground">
                        {children}
                    </div>
                )}
            </div>
            {action}
        </div>
    );
}

export { StatusNote };
export type { StatusNoteProps };
