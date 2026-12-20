import { ArrowSquareOutIcon, ClockCounterClockwiseIcon } from "@phosphor-icons/react";

import { cn } from "@/lib/utils.ts";
import { Button } from "@/components/ui/button.tsx";
import { Tag } from "./tag.tsx";

const REQUESTS_URL = "https://github.com/ProtocolPav/everthorn-site/blob/main/docs/api/nexuscore-requests.md";

/** On a tab, button or menu item whose feature waits on the API. */
function ComingSoonTag({ className }: { className?: string }) {
    return (
        <Tag tone="violet" className={className}>
            Coming soon
        </Tag>
    );
}

interface ComingSoonBannerProps extends Omit<React.ComponentProps<"div">, "title"> {
    title?: React.ReactNode;
    /** What the section will do and what it waits on. */
    description: React.ReactNode;
    /** Link to the request in docs/api/nexuscore-requests.md, e.g. "#13-activity". */
    request?: string;
}

/**
 * At the top of a section that is designed but waits on the API. Anything
 * below it is sample data, and says so.
 */
function ComingSoonBanner({ title = "Coming soon", description, request, className, ...props }: ComingSoonBannerProps) {
    return (
        <div
            data-slot="coming-soon-banner"
            className={cn("flex items-center gap-3 rounded-xl bg-violet-400/[0.06] px-3 py-3", className)}
            {...props}
        >
            <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-violet-400/10 text-violet-400">
                <ClockCounterClockwiseIcon className="size-4" />
            </span>
            <div className="min-w-0 flex-1">
                <p className="text-sm leading-5 font-bold">{title}</p>
                <p className="text-xs leading-4 font-light text-muted-foreground">{description}</p>
            </div>
            {request !== undefined && (
                <Button variant="outline" size="sm" asChild>
                    <a href={`${REQUESTS_URL}${request}`} target="_blank" rel="noreferrer">
                        <ArrowSquareOutIcon />
                        Feature request
                    </a>
                </Button>
            )}
        </div>
    );
}

export { ComingSoonBanner, ComingSoonTag };
