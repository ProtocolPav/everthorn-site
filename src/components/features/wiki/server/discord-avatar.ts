import { createServerFn } from "@tanstack/react-start";

import { getNexuscoreToken } from "@/lib/nexuscore-token.ts";

/**
 * The Discord ID of a player, read as text. NexusCore sends Discord IDs as JSON
 * numbers, which are too big for a JavaScript number, so `UserOut.user_id` on the
 * client is rounded and can't be used to look anyone up.
 */
async function discordIdOf(thornyId: number): Promise<string | null> {
    const token = await getNexuscoreToken();
    const response = await fetch(`${import.meta.env.VITE_NEXUSCORE_API_URL}/v1/guilds/me/users/${thornyId}`, {
        headers: { Authorization: `Bearer ${token}` },
    });
    if (!response.ok) return null;

    return (await response.text()).match(/"user_id"\s*:\s*"?(\d+)/)?.[1] ?? null;
}

/**
 * A player's Discord avatar, as saved the last time they signed in to the site.
 * Null when they have never signed in.
 */
export const getDiscordAvatar = createServerFn({ method: "GET" })
    .inputValidator((thornyId: unknown) => {
        if (typeof thornyId !== "number" || !Number.isInteger(thornyId) || thornyId <= 0) {
            throw new Error("A ThornyID is needed");
        }
        return thornyId;
    })
    .handler(async ({ data: thornyId }): Promise<string | null> => {
        const discordId = await discordIdOf(thornyId);
        if (!discordId) return null;

        const { authDatabase } = await import("@/lib/auth.ts");
        const result = await authDatabase.query<{ image: string | null }>(
            `SELECT image FROM "user" WHERE discord_id = $1 ORDER BY "updatedAt" DESC LIMIT 1`,
            [discordId],
        );

        return result.rows[0]?.image ?? null;
    });
