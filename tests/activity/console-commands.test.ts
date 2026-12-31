import { beforeEach, describe, expect, it, vi } from "vitest";

import { EMPTY_COMMAND_FILTERS, hasCommandFilters, toCommandParams } from "@/components/features/activity/lib/command-filters.ts";
import { PAGE_SCOPES } from "@/lib/nexuscore-token.ts";

const signedIn = vi.hoisted(() => ({ discordId: null as string | null }));

vi.mock("@/lib/signed-in-discord.ts", () => ({ signedInDiscordId: async () => signedIn.discordId }));
vi.mock("@/lib/nexuscore-token.ts", async (original) => ({
    ...(await original<typeof import("@/lib/nexuscore-token.ts")>()),
    getNexuscoreToken: async () => "page-token",
}));

const ROLES: Record<string, string> = { "1": "Owner", "2": "Community Manager", "3": "Member" };

/** Stands in for NexusCore. `grants` is what the site's key has, one entry per token asked for. */
function fakeNexuscore(grants: string[] = ["server.console:read server.console:write"]) {
    const log: { query: URLSearchParams; method: string; token: string }[] = [];
    let tokens = 0;

    vi.stubGlobal("fetch", async (url: string, init?: RequestInit) => {
        const { pathname, searchParams } = new URL(url);
        if (pathname === "/auth/token") {
            const scope = grants[Math.min(tokens, grants.length - 1)];
            tokens += 1;
            return Response.json({ access_token: `token-${tokens}`, expires_in: 3600, scope: scope ? scope.split(" ") : [] });
        }
        if (pathname.endsWith("/users/lookup")) {
            const role = ROLES[searchParams.get("discord_id")!];
            return role ? Response.json({ role }) : Response.json({}, { status: 404 });
        }
        log.push({ query: searchParams, method: init?.method ?? "GET", token: (init!.headers as Record<string, string>).Authorization });
        return Response.json({ total: 0, item_length: 0, next_cursor: null, items: [] });
    });
    return log;
}

async function read(params = {}) {
    const { readConsoleCommands } = await import("@/components/features/activity/server/console-commands.ts");
    return readConsoleCommands(new Headers(), params);
}

beforeEach(() => {
    vi.resetModules();
    vi.stubEnv("VITE_NEXUSCORE_API_URL", "http://nexuscore.test");
});

describe("reading the console command log", () => {
    it.each(["1", "2"])("works for an admin (%s)", async (discordId) => {
        const log = fakeNexuscore();
        signedIn.discordId = discordId;

        expect(await read({ search: "a b&c", thorny_ids: [4, 5], cursor: "next" })).toMatchObject({ items: [] });
        expect(log[0].method).toBe("GET");
        expect(log[0].query.toString()).toBe("limit=40&search=a+b%26c&cursor=next&thorny_ids=4&thorny_ids=5");
    });

    it.each([
        ["a member", "3"],
        ["someone who isn't a member", "4"],
        ["a visitor who isn't signed in", null],
    ])("is refused for %s", async (_who, discordId) => {
        const log = fakeNexuscore();
        signedIn.discordId = discordId;

        await expect(read()).rejects.toThrow("Only admins");
        expect(log).toEqual([]);
    });

    it("works as soon as the site's key gets the permission", async () => {
        const log = fakeNexuscore(["", "server.console:read server.console:write"]);
        signedIn.discordId = "1";

        await read();
        await read();
        await read();
        expect(log.map((call) => call.token)).toEqual(["Bearer token-1", "Bearer token-2", "Bearer token-2"]);
    });
});

it("leaves the console command log out of what pages may do", () => {
    expect(PAGE_SCOPES.filter((scope) => scope.includes("console") || scope.includes("admin"))).toEqual([]);
});

describe("toCommandParams", () => {
    it("leaves out empty filters", () => {
        expect(toCommandParams({ ...EMPTY_COMMAND_FILTERS, search: "  " })).toEqual({});
        expect(hasCommandFilters(EMPTY_COMMAND_FILTERS)).toBe(false);
    });

    it("sends text, players and a range", () => {
        const range = { after: "2026-12-01T00:00:00.000Z", before: "2026-12-02T00:00:00.000Z" };
        const filters = { ...EMPTY_COMMAND_FILTERS, ...range, search: " op ", thornyIds: [3] };

        expect(toCommandParams(filters)).toEqual({ ...range, search: "op", thorny_ids: [3] });
        expect(hasCommandFilters(filters)).toBe(true);
    });

    it("counts a window back from now, over any range", () => {
        const now = Date.parse("2026-12-31T12:00:00Z");
        const filters = { ...EMPTY_COMMAND_FILTERS, since: "24h" as const, before: "2020-01-01T00:00:00.000Z" };

        expect(toCommandParams(filters, now)).toEqual({ after: "2026-12-30T12:00:00.000Z" });
    });
});
