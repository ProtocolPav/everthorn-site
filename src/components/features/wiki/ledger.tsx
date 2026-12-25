import { useMemo } from "react";

import type { PageOut } from "@/api/nexuscore/model";
import { cn } from "@/lib/utils.ts";
import { AvatarGroup } from "@/components/ui/avatar.tsx";
import { LATELY, wikiStats } from "@/components/features/wiki/lib/featured.ts";
import { DiscordAvatar } from "@/components/features/wiki/page-people.tsx";

/** Faces beside the number of writers; more would push the dots away. */
const MAX_FACES = 4;

function Entry({ label, value, children }: { label: string; value?: number; children?: React.ReactNode }) {
    return (
        <div className="flex items-end gap-2">
            <dt className="text-[13px] leading-5 text-muted-foreground">{label}</dt>
            <span aria-hidden className="mb-1.5 min-w-3 flex-1 border-b border-dotted border-foreground/25" />
            <dd className={cn("flex h-6 items-center gap-2 transition-opacity duration-300", value === undefined && "opacity-0")}>
                {children}
                <span className="font-almendra text-xl leading-none tabular-nums">{(value ?? 0).toLocaleString("en")}</span>
            </dd>
        </div>
    );
}

function Column({ title, children }: { title: string; children: React.ReactNode }) {
    return (
        <section className="min-w-0 flex-1">
            <h2 className="mb-2 font-almendra text-lg leading-tight font-normal text-[oklch(0.44_0.14_52)] [word-spacing:0.1em] dark:text-[oklch(0.80_0.08_65)]">
                {title}
            </h2>
            <dl className="space-y-1.5">{children}</dl>
        </section>
    );
}

/** How the wiki is doing, written down like the index of an old book. Keeps its size while the pages load. */
export function WikiLedger({ pages }: { pages?: PageOut[] }) {
    const stats = useMemo(() => pages && wikiStats(pages, new Date()), [pages]);
    const writers = stats?.lately.people;

    return (
        <div data-slot="wiki-ledger" className="flex w-full gap-6 sm:max-w-xl sm:gap-10 lg:w-[30rem] lg:shrink-0 xl:w-[34rem]">
            <Column title={`Last ${LATELY} days`}>
                <Entry label="New pages" value={stats?.lately.added} />
                <Entry label="Updated" value={stats?.lately.updated} />
                <Entry label="Writers" value={writers?.length}>
                    <AvatarGroup className="-space-x-1 max-sm:hidden *:data-[slot=avatar]:ring-1">
                        {writers?.slice(0, MAX_FACES).map((user) => <DiscordAvatar key={user.thorny_id} user={user} size="sm" />)}
                    </AvatarGroup>
                </Entry>
            </Column>
            <Column title="All time">
                <Entry label="Pages" value={stats?.pages} />
                <Entry label="Edits" value={stats?.edits} />
                <Entry label="Writers" value={stats?.writers} />
            </Column>
        </div>
    );
}
