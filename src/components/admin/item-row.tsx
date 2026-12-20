import { cn } from "@/lib/utils.ts";
import { toneTint, type Tone } from "./tone.ts";

interface ItemRowProps extends Omit<React.ComponentProps<"div">, "title"> {
    /** An icon tile, a date tile or a player head. */
    leading?: React.ReactNode;
    title: React.ReactNode;
    /** Next to the title, usually a tag. */
    badge?: React.ReactNode;
    /** One muted line under the title. */
    meta?: React.ReactNode;
    /** The value or tag on the right. */
    value?: React.ReactNode;
    /** Muted line under the value. */
    valueMeta?: React.ReactNode;
    /** Lighter, for the item that is live or selected. */
    live?: boolean;
}

/**
 * A thing inside a card: a quest, event, project, session or pin. Extra
 * content (a progress bar) goes in `children`, under the title.
 */
function ItemRow({ leading, title, badge, meta, value, valueMeta, live = false, className, children, ...props }: ItemRowProps) {
    return (
        <div
            data-slot="item-row"
            data-live={live || undefined}
            className={cn(
                "flex min-h-14 items-center gap-3 rounded-xl px-3 py-2",
                live ? "bg-row-live [--surface:var(--row-live)]" : "bg-row [--surface:var(--row)]",
                className,
            )}
            {...props}
        >
            {leading}
            <div className="min-w-0 flex-1">
                <div className="flex min-w-0 items-center gap-2">
                    <p className="truncate text-sm leading-5">{title}</p>
                    {badge}
                </div>
                {meta && <p className="truncate text-xs leading-4 font-light text-muted-foreground">{meta}</p>}
                {children}
            </div>
            {(value != null || valueMeta != null) && (
                <div data-slot="item-row-value" className="flex shrink-0 flex-col items-end">
                    {value != null && <div className="text-sm leading-5 tabular-nums">{value}</div>}
                    {valueMeta != null && <p className="text-xs leading-4 font-light text-muted-foreground">{valueMeta}</p>}
                </div>
            )}
        </div>
    );
}

interface IconTileProps extends React.ComponentProps<"span"> {
    tone?: Tone;
}

/** A 40px tile holding an icon, tinted by what the item is. */
function IconTile({ tone = "grey", className, ...props }: IconTileProps) {
    return (
        <span
            data-slot="icon-tile"
            className={cn("grid size-10 shrink-0 place-items-center rounded-lg [&_svg]:size-4", toneTint[tone], className)}
            {...props}
        />
    );
}

/** A 40px tile with the month over the day, for things on a date. */
function DateTile({ date, className, ...props }: { date: Date | string } & React.ComponentProps<"span">) {
    const d = typeof date === "string" ? new Date(date) : date;
    return (
        <span
            data-slot="date-tile"
            className={cn("flex size-10 shrink-0 flex-col items-center justify-center rounded-lg bg-muted leading-none", className)}
            {...props}
        >
            <span className="text-[9px] font-bold tracking-[0.1em] text-muted-foreground uppercase">
                {d.toLocaleString("en-GB", { month: "short" })}
            </span>
            <span className="mt-0.5 text-base font-bold tabular-nums">{String(d.getDate()).padStart(2, "0")}</span>
        </span>
    );
}

export { DateTile, IconTile, ItemRow };
export type { IconTileProps, ItemRowProps };
