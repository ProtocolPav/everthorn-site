import { cn } from "@/lib/utils.ts";

interface EmptyStateProps extends Omit<React.ComponentProps<"div">, "title"> {
    icon: React.ReactNode;
    title: React.ReactNode;
    /** One line: why it's empty or what will show up here. */
    description?: React.ReactNode;
    /** At most one action, e.g. "Clear filters". */
    action?: React.ReactNode;
}

/** An empty list or a done queue, on the row surface. */
function EmptyState({ icon, title, description, action, className, ...props }: EmptyStateProps) {
    return (
        <div
            data-slot="empty-state"
            className={cn("flex flex-col items-center justify-center gap-1 rounded-xl bg-row px-6 py-8 text-center", className)}
            {...props}
        >
            <span className="mb-2 grid size-9 place-items-center rounded-lg bg-muted text-muted-foreground [&_svg]:size-4">
                {icon}
            </span>
            <p className="text-sm font-bold">{title}</p>
            {description && <p className="max-w-80 text-xs font-light text-muted-foreground">{description}</p>}
            {action && <div className="mt-2">{action}</div>}
        </div>
    );
}

export { EmptyState };
export type { EmptyStateProps };
