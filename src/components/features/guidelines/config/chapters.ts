import { ConfettiIcon, DoorOpenIcon, GlobeHemisphereWestIcon, HammerIcon, HandshakeIcon, type Icon, ListChecksIcon, WarningIcon } from "@phosphor-icons/react";

interface ChapterInfo {
    /** The chapter's `#link`, so don't change it. */
    id: string;
    label: string;
    icon: Icon;
    /** Sets `--tone`, the chapter's own colour. Red and green are taken: they mean don't and do. */
    tone: string;
}

/** The chapters of the Guidelines page, in reading order. */
export const CHAPTERS = [
    { id: "essentials", label: "Too long, didn't read", icon: ListChecksIcon, tone: "[--tone:var(--foreground)]" },
    { id: "joining", label: "Getting in", icon: DoorOpenIcon, tone: "[--tone:#0f766e] dark:[--tone:#5fd4c4]" },
    { id: "conduct", label: "Being a good neighbour", icon: HandshakeIcon, tone: "[--tone:#a8326f] dark:[--tone:#f59ac4]" },
    { id: "world", label: "Vanilla, with a twist", icon: GlobeHemisphereWestIcon, tone: "[--tone:#1d64a8] dark:[--tone:#74b9f7]" },
    { id: "projects", label: "Projects", icon: HammerIcon, tone: "[--tone:#a34a12] dark:[--tone:#f2a05e]" },
    { id: "things-to-do", label: "Things to do", icon: ConfettiIcon, tone: "[--tone:#6d3fc4] dark:[--tone:#b9a0fb]" },
    { id: "warnings", label: "When rules are broken", icon: WarningIcon, tone: "[--tone:#7d5a00] dark:[--tone:#f5d04e]" },
] as const satisfies readonly ChapterInfo[];

export type ChapterId = (typeof CHAPTERS)[number]["id"];

export const CHAPTER_IDS: readonly ChapterId[] = CHAPTERS.map(({ id }) => id);
