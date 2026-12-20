import { TrendDownIcon, TrendUpIcon } from "@phosphor-icons/react";

import { cn } from "@/lib/utils.ts";
import { Tag } from "./tag.tsx";

/**
 * The only container in the admin: a borderless card one step lighter than
 * the page. It holds a header and rows, 8px apart.
 */
function AdminCard({ className, ...props }: React.ComponentProps<"section">) {
    return (
        <section
            data-slot="admin-card"
            className={cn("flex min-w-0 flex-col gap-2 rounded-xl bg-card p-2 [--surface:var(--card)]", className)}
            {...props}
        />
    );
}

interface AdminCardHeaderProps extends Omit<React.ComponentProps<"header">, "title"> {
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
        <header data-slot="admin-card-header" className={cn("flex items-start gap-3 px-1 pt-1", className)} {...props}>
            <div className="min-w-0 flex-1">
                <h2 className="flex items-center gap-2 text-base leading-6 font-bold">
                    {title}
                    {trend != null && Number.isFinite(trend) && <TrendTag value={trend} />}
                </h2>
                {description && (
                    <p data-slot="admin-card-description" className="truncate text-sm font-light text-muted-foreground">
                        {description}
                    </p>
                )}
            </div>
            {action && <div data-slot="admin-card-action" className="flex shrink-0 items-center">{action}</div>}
        </header>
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
