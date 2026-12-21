import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { EyeIcon, MagnifyingGlassIcon } from "@phosphor-icons/react";

import { Button } from "@/components/ui/button.tsx";
import { Input } from "@/components/ui/input.tsx";
import { PlayerHead } from "@/components/admin/player-head.tsx";
import { getUserDisplayName, useUserSearch } from "@/hooks/use-guild-users.ts";
import { getRollbackPreview, getRollbackServer } from "@/components/features/rollback/server/rollback-server.ts";
import type { UserOut } from "@/api/nexuscore/model";

import { GateScreen, LoadingScreen } from "./loading-screen.tsx";
import { ROLLBACK_SLIDES } from "./slides/index.ts";
import { StoryPlayer } from "./story-player.tsx";

const POLL_MS = 1500;

interface PreviewPlayerProps {
    user: UserOut;
    onClose: () => void;
}

/** Plays one player's Rollback full screen, without recording any views for them. */
function PreviewPlayer({ user, onClose }: PreviewPlayerProps) {
    const rollback = useQuery({
        queryKey: ["rollback", "preview", user.thorny_id],
        queryFn: () => getRollbackPreview({ data: user.thorny_id }),
        refetchInterval: (query) => (query.state.data?.state === "pending" ? POLL_MS : false),
        refetchOnWindowFocus: false,
    });
    const server = useQuery({
        queryKey: ["rollback", "server"],
        queryFn: () => getRollbackServer(),
        refetchInterval: (query) => (query.state.data?.state === "pending" ? POLL_MS * 2 : false),
        refetchOnWindowFocus: false,
        staleTime: Infinity,
    });

    const result = rollback.data;
    let screen: React.ReactNode;
    if (rollback.isError || result?.state === "unavailable" || result?.state === "signed-out" || result?.state === "not-member") {
        screen = (
            <GateScreen
                title="No preview"
                body={`Couldn't load ${getUserDisplayName(user)}'s Rollback.`}
                action={{ label: "Close", onClick: onClose }}
            />
        );
    } else if (result?.state === "failed") {
        screen = (
            <GateScreen
                title="Compute failed"
                body={result.error ?? "NexusCore couldn't build this Rollback."}
                action={{ label: "Close", onClick: onClose }}
            />
        );
    } else if (result?.state === "ready") {
        screen = (
            <StoryPlayer
                rollback={result.data}
                server={server.data?.state === "ready" ? server.data.data : null}
                slides={ROLLBACK_SLIDES}
                onClose={onClose}
                preview
            />
        );
    } else {
        screen = <LoadingScreen status={result?.state === "pending" ? result.status : null} />;
    }

    return (
        <div data-slot="rollback-preview" className="fixed inset-0 z-[100]">
            {screen}
            <div className="pointer-events-none fixed top-3 left-1/2 z-[110] -translate-x-1/2 rounded bg-black/70 px-3 py-1 font-minecraft-seven text-[12px] text-[#FFFF55]">
                Previewing {getUserDisplayName(user)}
            </div>
        </div>
    );
}

/**
 * Admin page to watch anyone's Rollback, before or after it opens. Opening a
 * preview queues that player's compute if needed, but leaves their own
 * opened and completed markers alone.
 */
function RollbackAdminPreview() {
    const [query, setQuery] = useState("");
    const [previewing, setPreviewing] = useState<UserOut | null>(null);
    const term = query.trim();
    const search = useUserSearch(term);
    const results = search.data?.items ?? [];

    return (
        <div className="mx-auto max-w-2xl space-y-4 p-4">
            <div className="space-y-1">
                <h2 className="text-lg font-semibold">Preview a Rollback</h2>
                <p className="text-sm text-muted-foreground">
                    Watch any player's Rollback 2026 as they'll see it. Nothing is recorded against them; if it hasn't been computed yet,
                    it's computed now.
                </p>
            </div>

            <div className="relative">
                <MagnifyingGlassIcon className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
                <Input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Username or gamertag" className="pl-8" />
            </div>

            <div className="flex flex-col divide-y rounded-md border">
                {!term ? (
                    <p className="px-3 py-6 text-center text-sm text-muted-foreground">Type a name to find a player.</p>
                ) : search.isLoading ? (
                    <p className="px-3 py-6 text-center text-sm text-muted-foreground">Searching…</p>
                ) : results.length === 0 ? (
                    <p className="px-3 py-6 text-center text-sm text-muted-foreground">No players match “{term}”.</p>
                ) : (
                    results.map((user) => {
                        const name = getUserDisplayName(user);
                        return (
                            <div key={user.thorny_id} className="flex items-center gap-3 px-3 py-2">
                                <PlayerHead xuid={user.xuid} name={name} size={32} patron={user.patron} />
                                <div className="flex min-w-0 flex-1 flex-col">
                                    <span className="truncate text-sm font-medium">{name}</span>
                                    {user.username && user.gamertag ? (
                                        <span className="truncate text-[11px] text-muted-foreground">{user.gamertag}</span>
                                    ) : null}
                                </div>
                                <Button size="xs" variant="ghost" onClick={() => setPreviewing(user)}>
                                    <EyeIcon /> Preview
                                </Button>
                            </div>
                        );
                    })
                )}
            </div>

            {previewing ? <PreviewPlayer user={previewing} onClose={() => setPreviewing(null)} /> : null}
        </div>
    );
}

export { RollbackAdminPreview };
