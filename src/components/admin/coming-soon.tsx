import { ArrowSquareOutIcon, ClockCounterClockwiseIcon } from "@phosphor-icons/react";

import { cn } from "@/lib/utils.ts";
import { Button } from "@/components/ui/button.tsx";
import { Item, ItemActions, ItemContent, ItemDescription, ItemMedia, ItemTitle } from "@/components/ui/item.tsx";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip.tsx";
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

interface ComingSoonBannerProps extends Omit<React.ComponentProps<typeof Item>, "title"> {
    title?: React.ReactNode;
    /** What the section will do and what it waits on. */
    description: React.ReactNode;
    /** Anchor of the request in docs/api/nexuscore-requests.md, e.g. "#13-activity-feed". */
    request?: string;
}

/**
 * At the top of a section that is designed but waits on the API, on a shadcn
 * Item. Anything below it is sample data, and says so.
 */
function ComingSoonBanner({ title = "Coming soon", description, request, className, ...props }: ComingSoonBannerProps) {
    return (
        <Item
            data-slot="coming-soon-banner"
            className={cn("flex-nowrap gap-3 rounded-xl border-0 bg-violet-400/[0.06] px-3 py-3", className)}
            {...props}
        >
            <ItemMedia className="size-8 rounded-lg bg-violet-400/10 text-violet-400 [&_svg]:size-4">
                <ClockCounterClockwiseIcon />
            </ItemMedia>
            <ItemContent className="min-w-0 gap-0">
                <ItemTitle className="leading-5 font-bold">{title}</ItemTitle>
                <ItemDescription className="text-xs leading-4">{description}</ItemDescription>
            </ItemContent>
            {request !== undefined && (
                <ItemActions>
                    <Button variant="outline" size="sm" asChild>
                        <a href={`${REQUESTS_URL}${request}`} target="_blank" rel="noreferrer">
                            <ArrowSquareOutIcon />
                            Feature request
                        </a>
                    </Button>
                </ItemActions>
            )}
        </Item>
    );
}

interface ComingSoonTooltipProps {
    /** A disabled button, tab or menu item. */
    children: React.ReactNode;
    /** What it waits on, e.g. "Needs a Declined status in NexusCore". */
    reason?: string;
    className?: string;
}

/**
 * Wraps a disabled control so it still explains itself on hover and focus. A
 * disabled button gets no pointer events, so the span carries the tooltip.
 */
function ComingSoonTooltip({ children, reason, className }: ComingSoonTooltipProps) {
    return (
        <Tooltip>
            <TooltipTrigger asChild>
                <span
                    tabIndex={0}
                    data-slot="coming-soon-tooltip"
                    className={cn("inline-flex rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring/50", className)}
                >
                    {children}
                </span>
            </TooltipTrigger>
            <TooltipContent>{reason ? `Coming soon. ${reason}` : "Coming soon"}</TooltipContent>
        </Tooltip>
    );
}

export { ComingSoonBanner, ComingSoonTag, ComingSoonTooltip };
