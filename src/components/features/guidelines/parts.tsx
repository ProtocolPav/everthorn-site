import type * as React from "react";
import { createLink } from "@tanstack/react-router";
import { CheckCircleIcon, type Icon, LinkSimpleIcon, XCircleIcon } from "@phosphor-icons/react";

import { ComingSoonTag } from "@/components/admin/coming-soon.tsx";
import { CopyButton } from "@/components/admin/copy-button.tsx";
import { cn } from "@/lib/utils.ts";
import { CHAPTERS, type ChapterId } from "./config/chapters";

/** Leaves room for the header, and for the chapter bar on phones, when a link leads here. */
export const SCROLL_ROOM = "scroll-mt-32 outline-none lg:scroll-mt-24";

function HeadingLink({ id }: { id: string }) {
    return (
        <CopyButton
            value={`${import.meta.env.VITE_BASE_URL}/guidelines#${id}`}
            label="Link"
            icon={<LinkSimpleIcon className="size-4" />}
            className="-my-1.5 ml-1 size-8 align-middle opacity-0 transition-opacity group-hover/heading:opacity-100 focus-visible:opacity-100 pointer-coarse:opacity-50"
        />
    );
}

interface ChapterProps extends React.ComponentProps<"section"> {
    id: ChapterId;
    /** What the chapter comes down to, in one short sentence. */
    lead: React.ReactNode;
}

/** One stop on the road: a panel in the chapter's colour, with a `Topic` in every row. */
export function Chapter({ id, lead, className, children, ...props }: ChapterProps) {
    const { icon: ChapterIcon, label, tone } = CHAPTERS.find((chapter) => chapter.id === id)!;

    return (
        <section
            id={id}
            tabIndex={-1}
            aria-labelledby={`${id}-title`}
            data-slot="chapter"
            className={cn(SCROLL_ROOM, tone, "mb-10 overflow-hidden rounded-xl bg-row last:mb-4 md:mb-14", className)}
            {...props}
        >
            <header className="flex items-center gap-4 bg-[color-mix(in_oklab,var(--tone)_25%,var(--background))] p-4 md:gap-5 md:px-6 md:py-5">
                <ChapterIcon aria-hidden weight="duotone" className="size-10 shrink-0 text-(--tone) md:size-12" />
                <div className="min-w-0">
                    <h2 id={`${id}-title`} className="group/heading font-minecraft-ten text-2xl leading-[1.1] tracking-normal text-balance md:text-[34px]">
                        {label}
                        <HeadingLink id={id} />
                    </h2>
                    <p className="mt-1 text-base leading-snug text-foreground/80 md:text-lg">{lead}</p>
                </div>
            </header>
            <div className="divide-y divide-foreground/10">{children}</div>
        </section>
    );
}

type TopicProps = Omit<React.ComponentProps<"div">, "title"> & {
    /** The topic's `#link`, so don't change it. */
    id: string;
    title: string;
    /** "no" for a topic that is itself a don't. */
    kind?: "no";
} & (
        | { icon: Icon; step?: never }
        /** Within `Steps`: its place in the order, shown instead of an icon. */
        | { step: number; icon?: never }
    );

/** A row of a chapter that people get linked to: its icon and name, then a few short sentences. */
export function Topic({ id, title, icon: TopicIcon, kind, step, className, children, ...props }: TopicProps) {
    return (
        <div
            id={id}
            tabIndex={-1}
            role={step ? "listitem" : undefined}
            data-slot="topic"
            className={cn(
                SCROLL_ROOM,
                "grid grid-cols-[1.75rem_minmax(0,1fr)] gap-x-3 gap-y-1 px-4 py-4 transition-colors duration-500 focus:bg-foreground/6 sm:grid-cols-[1.75rem_12.5rem_minmax(0,1fr)] sm:gap-x-3.5 md:px-6",
                // The line from this number to the next one
                step &&
                    "relative before:absolute before:top-12 before:-bottom-2.5 before:left-7 before:w-1 max-sm:py-3 max-sm:before:top-11 max-sm:before:-bottom-1.5 before:bg-[color-mix(in_oklab,var(--tone)_40%,var(--row))] last:before:hidden md:before:left-9",
                kind === "no" && "[--tone:var(--color-red-700)] dark:[--tone:var(--color-red-400)]",
                className,
            )}
            {...props}
        >
            {TopicIcon ? (
                <TopicIcon aria-hidden weight="duotone" className="size-6.5 text-(--tone)" />
            ) : (
                <span className="text-center font-minecraft-ten text-[26px] leading-6.5 text-(--tone)">{step}</span>
            )}
            <h3 className="group/heading self-start text-lg leading-6.5 font-bold tracking-normal md:text-lg">
                {title}
                <HeadingLink id={id} />
            </h3>
            <div className="col-start-2 grid gap-2.5 text-base leading-6.5 text-foreground/75 sm:col-start-3 [&_strong]:text-foreground">{children}</div>
        </div>
    );
}

interface TopicGroupProps extends React.ComponentProps<"div"> {
    id: string;
    /** Where these topics apply or who they are for, in a word or two. */
    label: string;
    /** An `ItemSlot` that shows what the part is about. */
    mark: React.ReactNode;
}

/** Splits a chapter's topics in parts, with a titled line above each one. */
export function TopicGroup({ id, label, mark, className, children, ...props }: TopicGroupProps) {
    return (
        <div role="group" aria-labelledby={id} data-slot="topic-group" className={cn("group/part border-b-0!", className)} {...props}>
            <div className="flex items-center gap-2.5 px-4 pt-2 group-first/part:pt-4 sm:gap-3 md:px-6">
                <span className="-ml-0.5 flex shrink-0 [&_[data-slot=item-slot]]:size-8 [&_[data-slot=item-slot]]:border-2 [&_img]:size-5.5 [&_svg]:size-5">{mark}</span>
                <p id={id} className="font-minecraft-ten text-base leading-none md:text-lg">
                    {label}
                </p>
                <span aria-hidden className="h-0.5 flex-1 bg-[color-mix(in_oklab,var(--tone)_40%,var(--row))]" />
            </div>
            <div className="divide-y divide-foreground/10">{children}</div>
        </div>
    );
}

/** Topics to do in this order. A line joins their numbers. */
export function Steps(props: React.ComponentProps<"div">) {
    return <div role="list" data-slot="steps" {...props} />;
}

/** The word that says it isn't allowed. */
export function No(props: React.ComponentProps<"strong">) {
    return <strong className="text-red-700! dark:text-red-300!" {...props} />;
}

/** What to do or not to do, with a tick or a cross. */
export function Verdict({ ok, children }: { ok: boolean; children: React.ReactNode }) {
    const VerdictIcon = ok ? CheckCircleIcon : XCircleIcon;
    return (
        <li className="flex gap-2.5">
            <VerdictIcon aria-label={ok ? "Do" : "Don't"} weight="fill" className={cn("mt-0.75 size-5 shrink-0", ok ? "text-emerald-700 dark:text-emerald-300" : "text-red-700 dark:text-red-300")} />
            <span>{children}</span>
        </li>
    );
}

/** Short names side by side, in the chapter's colour. */
export function Chips({ className, ...props }: React.ComponentProps<"ul">) {
    return <ul data-slot="chips" className={cn("flex flex-wrap gap-2", className)} {...props} />;
}

export function Chip({ icon: ChipIcon, className, children }: { icon?: Icon; className?: string; children: React.ReactNode }) {
    return (
        <li className={cn("flex items-center gap-1.5 rounded-md bg-[color-mix(in_oklab,var(--tone)_15%,transparent)] px-2.5 py-1 text-[15px] text-foreground", className)}>
            {ChipIcon && <ChipIcon aria-hidden weight="duotone" className="size-4.5 text-(--tone)" />}
            {children}
        </li>
    );
}

/** Something to type or enter exactly like this. A click anywhere on it copies it. */
export function CopyChip({ value, label }: { value: string; label: string }) {
    return (
        <span
            data-slot="copy-chip"
            className="relative inline-flex items-center gap-0.5 rounded-md bg-foreground/10 py-0.5 pr-0.5 pl-2 align-baseline font-mono text-[0.9em] leading-normal text-foreground transition-colors hover:bg-foreground/15"
        >
            {value}
            <CopyButton value={value} label={label} className="after:absolute after:inset-0" />
        </span>
    );
}

/** In place of a link to something that isn't there yet, like a wiki page or a channel. */
export function SoonTag() {
    return <ComingSoonTag className="bg-violet-500/15 align-middle text-violet-700 dark:text-violet-300" />;
}

/** An item from the game in an inventory slot, or something else that fits in one. */
export function ItemSlot({ item, className, children }: { item?: string; className?: string; children?: React.ReactNode }) {
    return (
        <span
            aria-hidden
            data-slot="item-slot"
            className={cn(
                "grid size-11 shrink-0 place-items-center border-3 border-t-black/45 border-r-white/20 border-b-white/20 border-l-black/45 bg-[#8b8b8b] dark:border-t-black dark:border-l-black dark:border-r-white/15 dark:border-b-white/15 dark:bg-[#2c2c2c]",
                className,
            )}
        >
            {item && <img src={`/guidelines/items/${item}.png`} alt="" width={32} height={32} className="size-7.5 [image-rendering:pixelated]" />}
            {children}
        </span>
    );
}

/** A photo of the world, with a line about it. */
export function Picture({ src, alt, caption, className, imageClassName }: { src: string; alt: string; caption?: React.ReactNode; className?: string; imageClassName?: string }) {
    return (
        <figure data-slot="picture" className={className}>
            <img src={src} alt={alt} loading="lazy" decoding="async" className={cn("w-full rounded-lg object-cover", imageClassName)} />
            {caption && <figcaption className="mt-2 text-sm text-muted-foreground">{caption}</figcaption>}
        </figure>
    );
}

/** The look of a link within a sentence, for links `TextLink` can't make. */
export const TEXT_LINK =
    "rounded-sm text-foreground underline decoration-foreground/35 decoration-1 underline-offset-4 outline-none transition-colors hover:decoration-foreground focus-visible:ring-2 focus-visible:ring-foreground/70";

function TextAnchor({ className, ...props }: React.ComponentProps<"a">) {
    return <a className={cn(TEXT_LINK, className)} {...props} />;
}

/** A link within a sentence. */
export const TextLink = createLink(TextAnchor);
