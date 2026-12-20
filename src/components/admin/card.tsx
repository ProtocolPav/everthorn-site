import { TrendDownIcon, TrendUpIcon } from "@phosphor-icons/react";

import { cn } from "@/lib/utils.ts";
import { Card, CardAction, CardDescription, CardHeader, CardTitle } from "@/components/ui/card.tsx";
import { Tag } from "./tag.tsx";

/**
 * The only container in the admin: a shadcn Card without its border and
 * shadow, one step lighter than the page. It holds a header and rows, 8px
 * apart.
 */
function AdminCard({ className, ...props }: React.ComponentProps<typeof Card>) {
    return (
        <Card
            data-variant="admin"
            className={cn("min-w-0 gap-2 rounded-xl border-0 p-2 shadow-none [--surface:var(--card)]", className)}
            {...props}
        />
    );
}

interface AdminCardHeaderProps extends Omit<React.ComponentProps<typeof CardHeader>, "title"> {
    title: React.ReactNode;
    /** One line that says the range or scope, e.g. "Last 7 days". */
    description?: React.ReactNode;
    /** Percentage change shown as a green or red badge next to the title. */
    trend?: number | null;
    /** At most one action: range tabs or a "View all" link. */
    action?: React.ReactNode;
}

/** Title, one line of description and at most one action on the right. */
function AdminCardHeader({ title, description, trend, action, className, ...props }: AdminCardHeaderProps) {
    return (
        <CardHeader className={cn("gap-0 px-1 pt-1", className)} {...props}>
            <CardTitle className="flex items-center gap-2 text-base leading-6 font-bold">
                {title}
                {trend != null && Number.isFinite(trend) && <TrendTag value={trend} />}
            </CardTitle>
            {description && <CardDescription className="truncate font-light">{description}</CardDescription>}
            {action && <CardAction className="flex items-center">{action}</CardAction>}
        </CardHeader>
    );
}

/** A percentage change: green and up, or red and down. */
function TrendTag({ value, className }: { value: number; className?: string }) {
    const up = value >= 0;
    return (
        <Tag
            tone={up ? "green" : "red"}
            icon={up ? <TrendUpIcon /> : <TrendDownIcon />}
            className={cn("tabular-nums", className)}
        >
            {Math.abs(value).toFixed(1)}%
        </Tag>
    );
}

export { AdminCard, AdminCardHeader, TrendTag };
export type { AdminCardHeaderProps };
