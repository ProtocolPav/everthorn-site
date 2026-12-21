import type { MyRollback } from "@/components/features/rollback/server/rollback-server.ts";
import type { RollbackServerOut } from "@/components/features/rollback/types";

interface SlideProps {
    rollback: MyRollback;
    /** Server-wide numbers; null while they load or if they failed. */
    server: RollbackServerOut | null;
    /** True while this slide is on screen. Start timelines from here. */
    active: boolean;
    /** True while the viewer holds to pause; long-running animations should wait. */
    paused: boolean;
    /** Advance to the next slide, for slides that end on a button. */
    onNext: () => void;
    /** True when staff are previewing someone else's Rollback: record nothing. */
    preview: boolean;
    /** Go back to the first slide. */
    restart: () => void;
    /** Play a sound only if the viewer hasn't muted. */
    play: (sound: string, options?: { pitch?: number; volume?: number; delay?: number }) => void;
}

interface SlideDef {
    key: string;
    /** 1 to 4; picks the music layers and the act label. */
    act: 1 | 2 | 3 | 4;
    title: string;
    component: React.ComponentType<SlideProps>;
    /** Milliseconds before auto-advance; Infinity waits for the slide. */
    duration?: number;
    /** Taps and swipes can't skip it; the slide's own button moves on. */
    waitForAction?: boolean;
    /** Skip the slide when NexusCore marks this key as hidden. */
    hideKey?: string;
    /** Background behind the frame on desktop, any CSS colour. */
    tint: string;
}

export type { SlideDef, SlideProps };
