import { createServerFn } from "@tanstack/react-start";
import { getRequestHeaders } from "@tanstack/react-start/server";
import { z } from "zod";

import type { CommandParams } from "@/components/features/activity/lib/command-filters.ts";
import { consoleLogRequest, type ConsoleCommandOut } from "@/lib/nexuscore-console.ts";
import { getNexuscoreToken } from "@/lib/nexuscore-token.ts";
import { signedInDiscordId } from "@/lib/signed-in-discord.ts";

/** Who sees the admin panel, and so the log. */
const ADMIN_ROLES = ["Owner", "Community Manager"];
const PAGE_SIZE = 40;

interface ConsoleCommandPage {
    total: number;
    next_cursor: string | null;
    items: ConsoleCommandOut[];
}

const paramsSchema = z.object({
    search: z.string().optional(),
    thorny_ids: z.array(z.number().int().positive()).optional(),
    after: z.iso.datetime({ offset: true }).optional(),
    before: z.iso.datetime({ offset: true }).optional(),
    cursor: z.string().optional(),
});

async function isAdmin(headers: Headers): Promise<boolean> {
    const discordId = await signedInDiscordId(headers);
    if (!discordId) return false;

    const token = await getNexuscoreToken();
    const response = await fetch(`${import.meta.env.VITE_NEXUSCORE_API_URL}/v1/guilds/me/users/lookup?discord_id=${discordId}`, {
        headers: { Authorization: `Bearer ${token}` },
    });
    if (response.status === 404) return false;
    if (!response.ok) throw new Error("Your role couldn't be checked. Try again in a moment.");
    return ADMIN_ROLES.includes((await response.json()).role);
}

/** A page of the console command log, for admins only. */
export async function readConsoleCommands(headers: Headers, params: CommandParams & { cursor?: string }): Promise<ConsoleCommandPage> {
    if (!(await isAdmin(headers))) throw new Error("Only admins can see the console command log.");

    const query = new URLSearchParams({ limit: `${PAGE_SIZE}` });
    for (const key of ["search", "after", "before", "cursor"] as const) {
        if (params[key]) query.set(key, params[key]);
    }
    for (const thornyId of params.thorny_ids ?? []) query.append("thorny_ids", `${thornyId}`);
    return consoleLogRequest<ConsoleCommandPage>(`?${query}`);
}

export const listConsoleCommands = createServerFn({ method: "GET" })
    .inputValidator(paramsSchema)
    .handler(({ data }) => readConsoleCommands(getRequestHeaders() as unknown as Headers, data));
