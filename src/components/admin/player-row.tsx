import type { UserOut } from "@/api/nexuscore/model";
import { cn } from "@/lib/utils.ts";
import { PlayerHead, type PlayerHeadSize } from "./player-head.tsx";

/** What every player display needs, whichever endpoint it came from. */
interface AdminPlayer {
    thornyId?: number;
    /** Whitelist name, or the best name we have. */
    name: string;
    /** Xbox gamertag, shown as @gamertag. */
    gamertag?: string | null;
    xuid?: string | null;
    patron?: boolean;
}

/** Maps a NexusCore user to the shape player displays use. */
function playerFromUser(user: Pick<UserOut, "thorny_id" | "whitelist" | "gamertag" | "username" | "xuid" | "patron">): AdminPlayer {
    return {
        thornyId: user.thorny_id,
        name: user.whitelist ?? user.gamertag ?? user.username ?? `Player ${user.thorny_id}`,
        gamertag: user.gamertag,
        xuid: user.xuid,
        patron: user.patron,
    };
}

interface PlayerNameProps extends React.ComponentProps<"span"> {
    player: AdminPlayer;
    online?: boolean;
    /** 24 or 32 in tables and mentions, 40 in rows. */
    size?: PlayerHeadSize;
    /** Show @gamertag under the name. */
    withGamertag?: boolean;
}

/** Head and name, for tables, mentions and owners. */
function PlayerName({ player, online, size = 24, withGamertag = false, className, ...props }: PlayerNameProps) {
    return (
        <span data-slot="player-name" className={cn("inline-flex min-w-0 items-center gap-2", className)} {...props}>
            <PlayerHead xuid={player.xuid} name={player.name} size={size} online={online} patron={player.patron} />
            <span className="min-w-0">
                <span className="block truncate text-sm leading-5">{player.name}</span>
                {withGamertag && <Gamertag gamertag={player.gamertag} />}
            </span>
        </span>
    );
}

function Gamertag({ gamertag }: { gamertag?: string | null }) {
    return (
        <span data-slot="player-gamertag" className="block truncate text-xs leading-4 font-light text-muted-foreground">
            {gamertag ? `@${gamertag}` : "no gamertag yet"}
        </span>
    );
}

interface PlayerRowProps extends React.ComponentProps<"div"> {
    player: AdminPlayer;
    online?: boolean;
    /** The number on the right, e.g. "2h 14m". */
    value?: React.ReactNode;
    /** Under the value, e.g. "Playing now" or "Yesterday". */
    meta?: React.ReactNode;
    /** Something before the head, e.g. a rank. */
    leading?: React.ReactNode;
}

/**
 * A player in a list: head, whitelist name, @gamertag, and a value with meta
 * on the right. The row is lighter while the player is online.
 */
function PlayerRow({ player, online = false, value, meta, leading, className, children, ...props }: PlayerRowProps) {
    return (
        <div
            data-slot="player-row"
            data-online={online || undefined}
            className={cn(
                "flex min-h-14 items-center gap-3 rounded-xl px-3 py-2",
                online ? "bg-row-live [--surface:var(--row-live)]" : "bg-row [--surface:var(--row)]",
                className,
            )}
            {...props}
        >
            {leading}
            <PlayerHead xuid={player.xuid} name={player.name} size={40} online={online} patron={player.patron} />
            <div className="min-w-0 flex-1">
                <p className="truncate text-sm leading-5">{player.name}</p>
                <Gamertag gamertag={player.gamertag} />
            </div>
            {children}
            {(value != null || meta != null) && (
                <div data-slot="player-row-value" className="shrink-0 text-right">
                    {value != null && <p className="text-sm leading-5 tabular-nums">{value}</p>}
                    {meta != null && <p className="text-xs leading-4 font-light text-muted-foreground">{meta}</p>}
                </div>
            )}
        </div>
    );
}

export { Gamertag, PlayerName, PlayerRow, playerFromUser };
export type { AdminPlayer, PlayerNameProps, PlayerRowProps };
