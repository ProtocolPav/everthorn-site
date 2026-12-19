import { createFileRoute, notFound } from "@tanstack/react-router";
import { z } from "zod";

import { FIXTURE_ROLLBACK, FIXTURE_SERVER } from "@/components/features/rollback/fixtures.ts";
import { ComingSoonScreen, LoadingScreen } from "@/components/features/rollback/loading-screen.tsx";
import { ROLLBACK_SLIDES } from "@/components/features/rollback/slides/index.ts";
import { StoryPlayer } from "@/components/features/rollback/story-player.tsx";

const searchSchema = z.object({
    /** Slide number to start on, from 1. */
    slide: z.number().int().min(1).optional(),
    /** Show the loading screen at this progress (0–1) instead. */
    loading: z.number().min(0).max(1).optional(),
    /** Simulate the server totals still loading. */
    noServer: z.boolean().optional(),
    /** Show the coming-soon screen. */
    soon: z.boolean().optional(),
});

/** Plays Rollback with sample data, for working on slides. Dev builds only. */
function RollbackDev() {
    const { slide, loading, noServer, soon } = Route.useSearch();
    if (soon) return <ComingSoonScreen />;
    if (loading !== undefined) return <LoadingScreen status={{ status: "computing", position: 0, progress: loading }} />;
    return (
        <StoryPlayer
            rollback={FIXTURE_ROLLBACK}
            server={noServer ? null : FIXTURE_SERVER}
            slides={ROLLBACK_SLIDES}
            initialIndex={(slide ?? 1) - 1}
        />
    );
}

export const Route = createFileRoute("/(no-layout)/rollback/dev")({
    validateSearch: searchSchema,
    beforeLoad: () => {
        if (!import.meta.env.DEV) throw notFound();
    },
    component: RollbackDev,
    ssr: false,
});
