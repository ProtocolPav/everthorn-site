import { isFresh, requestNexuscoreToken, type NexuscoreClientToken } from "@/lib/nexuscore-client-token.ts";
import { NexuscoreError } from "@/lib/nexuscore-errors.ts";

/** Only for code on the server. The pages' own token (`nexuscore-token.ts`) leaves these out. */
const CONSOLE_SCOPES = ["server.console:read", "server.console:write"] as const;

/** A command in NexusCore's console command log. */
export interface ConsoleCommandOut {
    id: number;
    time: string;
    /** As text: Discord IDs are too big for a JavaScript number. */
    discord_id: string;
    /** Null when they aren't a member. */
    thorny_id: number | null;
    command: string;
    status: "pending" | "sent" | "rejected" | "failed" | "unknown";
    error: string | null;
}

let cachedToken: NexuscoreClientToken | null = null;

async function consoleToken(): Promise<string> {
    if (isFresh(cachedToken)) return cachedToken.value;

    const token = await requestNexuscoreToken(CONSOLE_SCOPES);
    // Not kept while the key lacks a scope, so the log works as soon as the key gets it
    if (CONSOLE_SCOPES.every((scope) => token.scopes.includes(scope))) cachedToken = token;
    return token.value;
}

/** Asks NexusCore's console command log. Server only. Throws when it doesn't answer with a success. */
export async function consoleLogRequest<T>(path = "", init?: { method: "POST"; body: unknown }): Promise<T> {
    const token = await consoleToken();
    const response = await fetch(`${import.meta.env.VITE_NEXUSCORE_API_URL}/v1/guilds/me/console-commands${path}`, {
        method: init?.method ?? "GET",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: init && JSON.stringify(init.body),
        signal: AbortSignal.timeout(10_000),
    });
    if (!response.ok) throw new NexuscoreError(response.status, await response.json().catch(() => null));
    return response.json();
}
