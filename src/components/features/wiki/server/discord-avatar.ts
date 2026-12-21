import { createServerFn } from "@tanstack/react-start";

import type { UserOut } from "@/api/nexuscore/model";
import { getNexuscoreToken } from "@/lib/nexuscore-token.ts";

/** The Discord ID of a player. NexusCore sends it as a string, so it is exact. */
async function discordIdOf(thornyId: number): Promise<string | null> {
    const token = await getNexuscoreToken();
    const response = await fetch(`${import.meta.env.VITE_NEXUSCORE_API_URL}/v1/guilds/me/users/${thornyId}`, {
        headers: { Authorization: `Bearer ${token}` },
    });
    if (!response.ok) return null;

    const user: UserOut = await response.json();
    return user.user_id;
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
