import { cn } from "@/lib/utils.ts";
import { Button } from "@/components/ui/button.tsx";
import { Tag } from "./tag.tsx";

interface ProblemNoteProps extends React.ComponentProps<"div"> {
    /** Amber for something staff should fix, red for something already failing. */
    tone?: "amber" | "red";
    /** What is wrong, e.g. "No rewards set". */
    problem: React.ReactNode;
    /** The fix, e.g. "Add rewards". */
    fix?: string;
    onFix?: () => void;
}

/** A problem shown where it happens, with its fix beside it. */
function ProblemNote({ tone = "amber", problem, fix, onFix, className, ...props }: ProblemNoteProps) {
    return (
        <div data-slot="problem-note" className={cn("flex min-w-0 items-center gap-1", className)} {...props}>
            <Tag tone={tone} className="min-w-0 truncate">
                {problem}
            </Tag>
            {fix && (
                <Button
                    variant="ghost"
                    size="sm"
                    onClick={onFix}
                    className="h-5 px-1.5 text-xs font-normal text-foreground"
                >
                    {fix}
                </Button>
            )}
        </div>
    );
}

export { ProblemNote };
export type { ProblemNoteProps };
