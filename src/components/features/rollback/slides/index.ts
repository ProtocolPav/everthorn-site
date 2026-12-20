import { SLIDE_DURATION, SLIDE_DURATION_INTERACTIVE } from "../motion.ts";
import { BootSlide } from "./s01-boot.tsx";
import { SpawnSlide } from "./s02-spawn.tsx";
import { HoursSlide } from "./s03-hours.tsx";
import { ClockSlide } from "./s04-clock.tsx";
import { LongestSlide } from "./s05-longest.tsx";
import { DigSlide } from "./s06-dig.tsx";
import { BuildSlide } from "./s07-build.tsx";
import { MainHandSlide } from "./s08-mainhand.tsx";
import { BestiarySlide } from "./s09-bestiary.tsx";
import { DiedSlide } from "./s10-died.tsx";
import { DimensionsSlide } from "./s11-dimensions.tsx";
import { TerritorySlide } from "./s12-territory.tsx";
import { QuestsSlide } from "./s13-advancements.tsx";
import { CrewSlide } from "./s14-crew.tsx";
import { ServerSlide } from "./s15-server.tsx";
import { LoomSlide } from "./s16-loom.tsx";
import { RevealSlide } from "./s17-reveal.tsx";
import { ShareSlide } from "./s18-share.tsx";
import { HallSlide } from "./s19-hall.tsx";
import type { SlideDef } from "./types.ts";

/** Every Rollback slide, in order. The player drops ones NexusCore hides. */
const ROLLBACK_SLIDES: SlideDef[] = [
    // Act I: restoring the world.
    { key: "boot", act: 1, title: "Rollback", component: BootSlide, duration: SLIDE_DURATION_INTERACTIVE, waitForAction: true, tint: "#1c1b20" },
    { key: "spawn", act: 1, title: "First login", component: SpawnSlide, tint: "#3d5a2a" },
    { key: "hours", act: 1, title: "Hours played", component: HoursSlide, tint: "#4a3524" },
    { key: "clock", act: 1, title: "Peak hour", component: ClockSlide, tint: "#1e2a4a" },
    { key: "longest", act: 1, title: "Longest session", component: LongestSlide, tint: "#3a3a3f" },
    // Act II: what your hands did.
    { key: "dig", act: 2, title: "Mining", component: DigSlide, tint: "#2a2a30" },
    { key: "build", act: 2, title: "Building", component: BuildSlide, tint: "#5a3a2a" },
    { key: "mainhand", act: 2, title: "Main hand", component: MainHandSlide, tint: "#3b2457" },
    { key: "bestiary", act: 2, title: "Bestiary", component: BestiarySlide, hideKey: "bestiary", tint: "#2a3d22" },
    { key: "died", act: 2, title: "Deaths", component: DiedSlide, duration: SLIDE_DURATION_INTERACTIVE, waitForAction: true, tint: "#5a1414" },
    // Act III: the world around you.
    { key: "dimensions", act: 3, title: "Dimensions", component: DimensionsSlide, hideKey: "dimensions", tint: "#3a1d5a" },
    { key: "territory", act: 3, title: "Territory", component: TerritorySlide, tint: "#2d4a5a" },
    { key: "quests", act: 3, title: "Quests", component: QuestsSlide, hideKey: "quests", tint: "#5a4a1d" },
    { key: "crew", act: 3, title: "Crew", component: CrewSlide, hideKey: "crew", tint: "#1d3a5a" },
    { key: "server", act: 3, title: "Everthorn's year", component: ServerSlide, duration: SLIDE_DURATION + 3000, tint: "#4a2d1d" },
    // Act IV: the loom.
    { key: "loom", act: 4, title: "The loom", component: LoomSlide, duration: SLIDE_DURATION_INTERACTIVE, waitForAction: true, tint: "#5a4524" },
    { key: "reveal", act: 4, title: "Your banner", component: RevealSlide, duration: 13_000, tint: "#7f5604" },
    { key: "share", act: 4, title: "Share", component: ShareSlide, duration: SLIDE_DURATION_INTERACTIVE, tint: "#8e1e1e" },
    { key: "hall", act: 4, title: "Hall of Banners", component: HallSlide, duration: SLIDE_DURATION_INTERACTIVE, tint: "#2a2a30" },
];

export { ROLLBACK_SLIDES };
