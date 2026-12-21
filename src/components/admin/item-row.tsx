import { cn } from "@/lib/utils.ts";
import { Item, ItemActions, ItemContent, ItemDescription, ItemMedia, ItemTitle } from "@/components/ui/item.tsx";
import { toneTint, type Tone } from "./tone.ts";

/**
 * The shadcn Item restyled as an admin row: the row grey (or the live grey),
 * the card's 14px radius, and a `--surface` for player heads inside it.
 */
function rowClasses(live: boolean) {
    return cn(
        "min-h-14 flex-nowrap gap-3 rounded-xl border-0 px-3 py-2",
        live ? "bg-row-live [--surface:var(--row-live)]" : "bg-row [--surface:var(--row)]",
    );
}

/** Title and meta lines, sized for rows. */
const rowTitle = "w-full min-w-0 gap-2 leading-5 font-normal [&>span:first-child]:truncate";
const rowMeta = "line-clamp-1 text-xs leading-4 text-wrap";

interface ItemRowProps extends Omit<React.ComponentProps<typeof Item>, "title"> {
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
        <Item data-live={live || undefined} className={cn(rowClasses(live), className)} {...props}>
            {leading && <ItemMedia>{leading}</ItemMedia>}
            <ItemContent className="min-w-0 gap-0">
                <ItemTitle className={rowTitle}>
                    <span>{title}</span>
                    {badge}
                </ItemTitle>
                {meta && <ItemDescription className={rowMeta}>{meta}</ItemDescription>}
                {children}
            </ItemContent>
            {(value != null || valueMeta != null) && (
                <ItemActions className="shrink-0 flex-col items-end gap-0">
                    {value != null && <div className="text-sm leading-5 tabular-nums">{value}</div>}
                    {valueMeta != null && <p className="text-xs leading-4 text-muted-foreground">{valueMeta}</p>}
                </ItemActions>
            )}
        </Item>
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
interface DateTileProps extends React.ComponentProps<"span"> {
    date: Date | string;
    /** What sits above the day: the month (default) or the weekday, as dailies use. */
    top?: "month" | "weekday";
    /** Read the date in UTC, for things keyed by UTC date like dailies. */
    utc?: boolean;
}

function DateTile({ date, top = "month", utc = false, className, ...props }: DateTileProps) {
    const d = typeof date === "string" ? new Date(date) : date;
    const timeZone = utc ? "UTC" : undefined;
    return (
        <span
            data-slot="date-tile"
            className={cn("flex size-10 shrink-0 flex-col items-center justify-center rounded-lg bg-muted leading-none", className)}
            {...props}
        >
            <span className="text-[9px] font-bold tracking-[0.1em] text-muted-foreground uppercase">
                {d.toLocaleString("en-GB", top === "weekday" ? { weekday: "short", timeZone } : { month: "short", timeZone })}
            </span>
            <span className="mt-0.5 text-base font-bold tabular-nums">
                {d.toLocaleString("en-GB", { day: "2-digit", timeZone })}
            </span>
        </span>
    );
}

export { DateTile, IconTile, ItemRow, rowClasses, rowMeta, rowTitle };
export type { IconTileProps, ItemRowProps };
