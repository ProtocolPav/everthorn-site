import { ArrowSquareOutIcon, ClockCounterClockwiseIcon } from "@phosphor-icons/react";

import { cn } from "@/lib/utils.ts";
import { Button } from "@/components/ui/button.tsx";
import { Item, ItemActions, ItemContent, ItemDescription, ItemMedia, ItemTitle } from "@/components/ui/item.tsx";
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
                <ItemDescription className="text-xs leading-4 font-light">{description}</ItemDescription>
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

export { ComingSoonBanner, ComingSoonTag };
