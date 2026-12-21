import { ArrowClockwiseIcon, WarningIcon } from "@phosphor-icons/react";
import { Button } from "@/components/ui/button.tsx";
import type { UnloadedPlayer } from "@/components/features/quests/hooks/use-quest-players.ts";

/** Most names listed before the rest fold into "and N more". */
const NAMES_SHOWN = 4;

/**
 * Members whose quest progress nexuscore wouldn't return. They may have
 * accepted this quest, so the list could be missing them. Hover for the error.
 */
function UnloadedPlayersNote({ unloaded, onRetry }: { unloaded: UnloadedPlayer[]; onRetry: () => void }) {
    const names = unloaded.slice(0, NAMES_SHOWN).map((player) => player.username);
    const more = unloaded.length - names.length;
    const errors = [...new Set(unloaded.map((player) => player.error))].join("\n");

    return (
        <div
            data-slot="unloaded-players-note"
            className="flex flex-wrap items-center gap-x-3 gap-y-1.5 rounded-xl bg-amber-500/[0.06] px-3 py-2 text-xs ring-1 ring-amber-500/20 ring-inset"
        >
            <WarningIcon weight="fill" className="size-4 shrink-0 text-amber-500" />
            <span className="min-w-0 flex-1" title={errors}>
                <span className="text-amber-500">
                    Couldn't check {unloaded.length} {unloaded.length === 1 ? "player" : "players"}
                </span>
                <span className="text-muted-foreground">
                    : {names.join(", ")}
                    {more > 0 && ` and ${more} more`}. They won't show here even if they accepted.
                </span>
            </span>
            <Button size="sm" variant="outline" className="h-7" onClick={onRetry}>
                <ArrowClockwiseIcon />
                Try again
            </Button>
        </div>
    );
}

export { UnloadedPlayersNote };
