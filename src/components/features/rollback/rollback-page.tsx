import { useCallback, useEffect, useRef } from "react";
import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";

import { signIn } from "@/lib/auth-client.ts";
import { getMyRollback, getRollbackServer, recordRollbackView } from "@/components/features/rollback/server/rollback-server.ts";

import { ComingSoonScreen, GateScreen, LoadingScreen } from "./loading-screen.tsx";
import { ROLLBACK_SLIDES } from "./slides/index.ts";
import { StoryPlayer } from "./story-player.tsx";

/** How often to ask NexusCore whether a pending Rollback is ready. */
const POLL_MS = 1500;

/**
 * The signed-in player's Rollback: asks for it (which queues the compute),
 * shows the loading screen while it's built, then plays it.
 */
function RollbackPage() {
    const navigate = useNavigate();
    const opened = useRef(false);

    const mine = useQuery({
        queryKey: ["rollback", "me"],
        queryFn: () => getMyRollback(),
        refetchInterval: (query) => (query.state.data?.state === "pending" ? POLL_MS : false),
        refetchOnWindowFocus: false,
        staleTime: Infinity,
    });

    const ready = mine.data?.state === "ready";
    const server = useQuery({
        queryKey: ["rollback", "server"],
        queryFn: () => getRollbackServer(),
        enabled: ready,
        refetchInterval: (query) => (query.state.data?.state === "pending" ? POLL_MS * 2 : false),
        refetchOnWindowFocus: false,
        staleTime: Infinity,
    });

    useEffect(() => {
        if (ready && !opened.current) {
            opened.current = true;
            void recordRollbackView({ data: "opened" }).catch(() => undefined);
        }
    }, [ready]);

    const onComplete = useCallback(() => {
        void recordRollbackView({ data: "completed" }).catch(() => undefined);
    }, []);
    const onClose = useCallback(() => void navigate({ to: "/" }), [navigate]);

    if (mine.isError) {
        return (
            <GateScreen
                title="Connection lost"
                body="We couldn't reach the server. Your Rollback is safe; try again in a moment."
                action={{ label: "Try again", onClick: () => void mine.refetch() }}
            />
        );
    }

    const result = mine.data;
    if (!result) return <LoadingScreen />;

    switch (result.state) {
        case "signed-out":
            return (
                <GateScreen
                    title="Log in to rewind"
                    body="Your Rollback is yours alone. Log in with Discord to see your year on Everthorn."
                    action={{ label: "Log in with Discord", onClick: () => void signIn() }}
                />
            );
        case "not-member":
            return (
                <GateScreen
                    title="No world to restore"
                    body="We couldn't find an Everthorn player linked to this Discord account."
                    action={{ label: "Back to Everthorn", onClick: onClose }}
                />
            );
        case "not-open":
            return <ComingSoonScreen action={{ label: "Back to Everthorn", onClick: onClose }} onOpen={() => void mine.refetch()} />;
        case "unavailable":
            return (
                <GateScreen
                    title="Can't reach the server"
                    body="Your Rollback couldn't be loaded right now. Try again in a moment."
                    action={{ label: "Try again", onClick: () => void mine.refetch() }}
                />
            );
        case "pending":
            return <LoadingScreen status={result.status} />;
        case "failed":
            return (
                <GateScreen
                    title="The rollback stalled"
                    body="Something went wrong while restoring your year. It's not you; give it a minute and try again."
                    action={{ label: "Try again", onClick: () => void mine.refetch() }}
                />
            );
        case "ready":
            return (
                <StoryPlayer
                    rollback={result.data}
                    server={server.data?.state === "ready" ? server.data.data : null}
                    slides={ROLLBACK_SLIDES}
                    onClose={onClose}
                    onComplete={onComplete}
                    completeAt="reveal"
                />
            );
    }
}

export { RollbackPage };
