interface GroupHeadingProps {
    /** At the end of the line, e.g. how many pages there are. */
    note: string;
    children: React.ReactNode;
}

/** The heading above a group of wiki cards, in the copper of "Chronicles". */
export function GroupHeading({ note, children }: GroupHeadingProps) {
    return (
        <div data-slot="group-heading" className="mb-4 flex items-center gap-4">
            <h2 className="min-w-0 truncate font-almendra text-2xl leading-tight font-normal text-[oklch(0.44_0.14_52)] [word-spacing:0.1em] dark:text-[oklch(0.80_0.08_65)]">
                {children}
            </h2>
            <span aria-hidden className="h-px min-w-4 flex-1 bg-linear-to-r from-[oklch(0.72_0.12_60)]/35 to-border" />
            <span className="shrink-0 text-[13px] text-muted-foreground tabular-nums">{note}</span>
        </div>
    );
}
