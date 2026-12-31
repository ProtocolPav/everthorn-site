import { consoleLogRequest, type ConsoleCommandOut } from "@/lib/nexuscore-console.ts";
import { signedInDiscordId } from "@/lib/signed-in-discord.ts";

/** What happened to a command, as saved in the log. */
interface Outcome {
    status: "sent" | "failed" | "unknown";
    error?: string;
}

// The log shows a command without a result as unknown after a minute, so these stay well under that
const STATUS_TIMEOUT = 5_000;
const SEND_TIMEOUT = 10_000;

const NEVER_CONNECTED = ["ECONNREFUSED", "ENOTFOUND", "EAI_AGAIN", "ConnectionRefused", "FailedToOpenSocket"];

const HTTP_STATUS: Record<Outcome["status"], number> = { sent: 200, failed: 502, unknown: 504 };

function neverConnected(error: unknown): boolean {
    const { code, cause } = error as { code?: string; cause?: { code?: string } };
    return NEVER_CONNECTED.includes(code ?? cause?.code ?? "");
}

function refuse(status: number, error: string): Response {
    return Response.json({ status: "refused", error }, { status });
}

/** Hands a command to Geode. "sent" means the server took it, not that it worked in game. */
async function sendToServer(command: string): Promise<Outcome> {
    // Each line would be a command of its own
    if (/[\r\n]/.test(command)) return { status: "failed", error: "A command can't contain line breaks." };

    const geode = import.meta.env.VITE_GEODE_URL;
    try {
        const response = await fetch(`${geode}/info/status`, { signal: AbortSignal.timeout(STATUS_TIMEOUT) });
        if (!response.ok) return { status: "failed", error: `Geode answered with status ${response.status}.` };
        if ((await response.json()).status === "stopped") return { status: "failed", error: "The server isn't running." };
    } catch {
        return { status: "failed", error: "Geode can't be reached." };
    }

    try {
        const response = await fetch(`${geode}/controls/command`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            // The server takes commands without the slash
            body: JSON.stringify({ command: command.trim().replace(/^\//, "") }),
            signal: AbortSignal.timeout(SEND_TIMEOUT),
        });
        if (response.ok) return { status: "sent" };
        return { status: response.status >= 500 ? "unknown" : "failed", error: `Geode answered with status ${response.status}.` };
    } catch (error) {
        if (neverConnected(error)) return { status: "failed", error: "Geode can't be reached." };
        return { status: "unknown", error: "Geode didn't answer, so the command may or may not have run." };
    }
}

/**
 * Runs a command from the web console. Every one is saved in NexusCore's log
 * first, and isn't sent when that fails.
 */
export async function runConsoleCommand(request: Request): Promise<Response> {
    let discordId: string | null;
    try {
        discordId = await signedInDiscordId(request.headers);
    } catch (error) {
        console.error("Couldn't check who sent a console command, so it wasn't sent:", error);
        return refuse(503, "The command wasn't sent, because your sign-in couldn't be checked.");
    }
    if (!discordId) return refuse(401, "Sign in to send commands.");

    // Only the command is read: who sent it comes from the sign-in
    const body: unknown = await request.json().catch(() => null);
    const command = (body as { command?: unknown } | null)?.command;
    if (typeof command !== "string" || !command.trim()) return refuse(400, "Type a command first.");

    let entry: ConsoleCommandOut;
    try {
        // The ID is sent as text, because it's too big for a JavaScript number
        entry = await consoleLogRequest<ConsoleCommandOut>("", { method: "POST", body: { discord_id: discordId, command } });
    } catch (error) {
        console.error("Couldn't log a console command, so it wasn't sent:", error);
        return refuse(503, "The command wasn't sent, because it couldn't be saved to the command log.");
    }

    if (entry.status === "rejected") return refuse(403, "You aren't allowed to send commands. This attempt was logged.");
    if (entry.status !== "pending") return refuse(503, "The command wasn't sent, because the command log gave an unexpected answer.");

    const outcome = await sendToServer(command);
    try {
        await consoleLogRequest(`/${entry.id}/result`, { method: "POST", body: outcome });
    } catch (error) {
        // The entry stays pending, which the log shows as unknown
        console.error(`Couldn't save the result of console command ${entry.id} (${outcome.status}):`, error);
    }
    return Response.json(outcome, { status: HTTP_STATUS[outcome.status] });
}
