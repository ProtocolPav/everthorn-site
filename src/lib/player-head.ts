const HEAD_BASE = "https://persona-secondary.franchise.minecraft-services.net/api/v1.0/profile/xuid";

/** Shown when a player has no XUID yet or their head fails to load. */
export const DEFAULT_PLAYER_HEAD = "/map/ui/steve.png";

/** The player's Minecraft head, from their Xbox profile. */
export function playerHeadUrl(xuid: string | null | undefined): string {
    return xuid ? `${HEAD_BASE}/${encodeURIComponent(xuid)}/image/head` : DEFAULT_PLAYER_HEAD;
}
