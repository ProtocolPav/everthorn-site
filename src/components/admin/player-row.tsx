import type { UserOut } from "@/api/nexuscore/model";
import { cn } from "@/lib/utils.ts";
import { Item, ItemActions, ItemContent, ItemDescription, ItemMedia, ItemTitle } from "@/components/ui/item.tsx";
import { PlayerHead, type PlayerHeadSize } from "./player-head.tsx";
import { rowClasses, rowMeta, rowTitle } from "./item-row.tsx";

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

function gamertagText(gamertag?: string | null) {
    return gamertag ? `@${gamertag}` : "no gamertag yet";
}

interface PlayerNameProps extends React.ComponentProps<"span"> {
    player: AdminPlayer;
    online?: boolean;
    /** 24 or 32 in tables and mentions. */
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
                {withGamertag && (
                    <span className="block truncate text-xs leading-4 font-light text-muted-foreground">
                        {gamertagText(player.gamertag)}
                    </span>
                )}
            </span>
        </span>
    );
}

interface PlayerRowProps extends React.ComponentProps<typeof Item> {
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
 * A player in a list, on a shadcn Item: head, whitelist name, @gamertag, and a
 * value with meta on the right. The row is lighter while the player is online.
 */
function PlayerRow({ player, online = false, value, meta, leading, className, children, ...props }: PlayerRowProps) {
    return (
        <Item data-online={online || undefined} className={cn(rowClasses(online), className)} {...props}>
            {leading}
            <ItemMedia>
                <PlayerHead xuid={player.xuid} name={player.name} size={40} online={online} patron={player.patron} />
            </ItemMedia>
            <ItemContent className="min-w-0 gap-0">
                <ItemTitle className={rowTitle}>
                    <span>{player.name}</span>
                </ItemTitle>
                <ItemDescription className={rowMeta}>{gamertagText(player.gamertag)}</ItemDescription>
            </ItemContent>
            {children}
            {(value != null || meta != null) && (
                <ItemActions className="shrink-0 flex-col items-end gap-0">
                    {value != null && <p className="text-sm leading-5 tabular-nums">{value}</p>}
                    {meta != null && <p className="text-xs leading-4 font-light text-muted-foreground">{meta}</p>}
                </ItemActions>
            )}
        </Item>
    );
}

export { PlayerName, PlayerRow, playerFromUser };
export type { AdminPlayer, PlayerNameProps, PlayerRowProps };
