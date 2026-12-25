import type * as React from "react";
import { createLink } from "@tanstack/react-router";
import { LinkSimpleIcon } from "@phosphor-icons/react";

import { CopyButton } from "@/components/admin/copy-button.tsx";
import { cn } from "@/lib/utils.ts";
import { CHAPTERS, type ChapterId } from "./config/chapters";

/** Leaves room for the header, and for the chapter bar on phones, when a link leads here. */
const SCROLL_ROOM = "scroll-mt-32 outline-none lg:scroll-mt-24";

function HeadingLink({ id }: { id: string }) {
    return (
        <CopyButton
            value={`${import.meta.env.VITE_BASE_URL}/guidelines#${id}`}
            label="Link"
            icon={<LinkSimpleIcon className="size-4" />}
            className="ml-2 size-8 align-middle opacity-0 transition-opacity group-hover/heading:opacity-100 focus-visible:opacity-100 pointer-coarse:opacity-60"
        />
    );
}

interface ChapterProps extends React.ComponentProps<"section"> {
    id: ChapterId;
    /** What the chapter comes down to, in a sentence or two. */
    intro: React.ReactNode;
}

/** One stop on the road. Its title is the one in the table of contents. */
export function Chapter({ id, intro, className, children, ...props }: ChapterProps) {
    return (
        <section id={id} tabIndex={-1} aria-labelledby={`${id}-title`} data-slot="chapter" className={cn(SCROLL_ROOM, "pb-20 last:pb-4 md:pb-28", className)} {...props}>
            <h2 id={`${id}-title`} className="group/heading font-minecraft-ten text-[28px] leading-[1.1] tracking-normal text-balance md:text-[40px]">
                {CHAPTERS.find((chapter) => chapter.id === id)?.label}
                <HeadingLink id={id} />
            </h2>
            <p className="mt-4 max-w-[60ch] text-lg leading-relaxed text-foreground/85 md:text-[19px]">{intro}</p>
            <div className="mt-10 grid gap-12">{children}</div>
        </section>
    );
}

interface TopicProps extends Omit<React.ComponentProps<"div">, "title"> {
    /** Also the topic's `#link`, so don't change it. */
    id: string;
    title: string;
}

/** Something within a chapter that people get linked to. Paragraphs and lists in it are styled here. */
export function Topic({ id, title, className, children, ...props }: TopicProps) {
    return (
        <div id={id} tabIndex={-1} data-slot="topic" className={cn(SCROLL_ROOM, "min-w-0", className)} {...props}>
            <h3 className="group/heading mb-2 text-xl leading-snug font-bold tracking-normal md:text-[22px]">
                {title}
                <HeadingLink id={id} />
            </h3>
            {children}
        </div>
    );
}

export function Text({ className, ...props }: React.ComponentProps<"p">) {
    return <p className={cn("max-w-[65ch] text-base leading-relaxed text-foreground/75 md:text-[17px] [&_strong]:text-foreground", className)} {...props} />;
}

export function BulletList({ className, ...props }: React.ComponentProps<"ul">) {
    return (
        <ul
            className={cn("mt-3 grid max-w-[65ch] list-disc gap-2 pl-5 text-base leading-relaxed text-foreground/75 marker:text-foreground/35 md:text-[17px] [&_strong]:text-foreground", className)}
            {...props}
        />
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

/** An item from the game in an inventory slot. */
export function ItemSlot({ item, className }: { item: string; className?: string }) {
    return (
        <span
            aria-hidden
            data-slot="item-slot"
            className={cn(
                "grid size-12 shrink-0 place-items-center border-3 border-t-black/45 border-r-white/20 border-b-white/20 border-l-black/45 bg-[#8b8b8b] dark:border-t-black dark:border-l-black dark:border-r-white/15 dark:border-b-white/15 dark:bg-[#2c2c2c]",
                className,
            )}
        >
            <img src={`/guidelines/items/${item}.png`} alt="" width={32} height={32} className="size-8 [image-rendering:pixelated]" />
        </span>
    );
}

/** Steps to follow in this order. */
export function Steps({ className, ...props }: React.ComponentProps<"ol">) {
    return <ol data-slot="steps" className={cn("grid gap-7 [counter-reset:step]", className)} {...props} />;
}

export function Step({ title, children }: { title: string; children: React.ReactNode }) {
    return (
        <li className="grid grid-cols-[2.25rem_minmax(0,1fr)] gap-x-4 [counter-increment:step]">
            <span aria-hidden className="font-minecraft-ten text-3xl leading-none text-[#8a7040] before:content-[counter(step)] dark:text-[#b39a61]" />
            <div>
                <h3 className="text-lg leading-snug font-bold tracking-normal md:text-xl">{title}</h3>
                <Text className="mt-1">{children}</Text>
            </div>
        </li>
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
