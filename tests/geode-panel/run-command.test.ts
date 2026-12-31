import { beforeEach, describe, expect, it, vi } from "vitest";

/** Who is signed in: the account they signed in with, and what their profile says. */
const signIn = vi.hoisted(() => ({ session: null as object | null, accountId: "" }));

vi.mock("@/lib/auth.ts", () => ({
    auth: { api: { getSession: async () => signIn.session } },
    authDatabase: {
        query: async (_sql: string, [userId]: string[]) => ({
            rows: userId === "site-user" ? [{ accountId: signIn.accountId }] : [],
        }),
    },
}));

const ADMIN = "700000000000000001";
const MEMBER = "700000000000000002";

type Answer = Response | Error;

/** Stands in for NexusCore and Geode, and keeps what they were asked in order. */
function fakeServices(answers: { save?: Answer; result?: Answer; status?: Answer; command?: Answer } = {}) {
    const calls: { to: "save" | "result" | "status" | "command"; body: any }[] = [];
    const log: { discord_id: string; command: string; status: string; error?: string }[] = [];

    vi.stubGlobal("fetch", async (url: string, init?: RequestInit) => {
        const { pathname } = new URL(url);
        if (pathname === "/auth/token") {
            return Response.json({ access_token: "token", expires_in: 3600, scope: String((init!.body as URLSearchParams).get("scope")).split(" ") });
        }

        const to = pathname === "/info/status" ? "status" : pathname === "/controls/command" ? "command" : pathname.endsWith("/result") ? "result" : "save";
        const body = init?.body ? JSON.parse(init.body as string) : null;
        calls.push({ to, body });

        const answer = answers[to];
        if (answer instanceof Error) throw answer;
        if (answer) return answer;

        if (to === "status") return Response.json({ status: "started" });
        if (to === "command") return new Response(null, { status: 201 });
        if (to === "result") {
            Object.assign(log[0], body);
            return Response.json(log[0]);
        }
        log.push({ ...body, status: body.discord_id === ADMIN ? "pending" : "rejected" });
        return Response.json({ id: 1, ...log[0] }, { status: 201 });
    });

    return { log, calls, asked: () => calls.map((call) => call.to), sent: () => calls.filter((call) => call.to === "command").map((call) => call.body.command) };
}

async function run(body: unknown) {
    const { runConsoleCommand } = await import("@/components/features/geode-panel/server/run-command.ts");
    const response = await runConsoleCommand(
        new Request("http://site.test/api/geode/controls/command", { method: "POST", body: typeof body === "string" ? body : JSON.stringify(body) }),
    );
    return { code: response.status, ...(await response.json()) } as { code: number; status: string; error?: string };
}

beforeEach(() => {
    vi.stubEnv("VITE_NEXUSCORE_API_URL", "http://nexuscore.test");
    vi.stubEnv("VITE_GEODE_URL", "http://geode.test");
    vi.spyOn(console, "error").mockImplementation(() => {});
    signIn.session = { user: { id: "site-user", discord_id: ADMIN } };
    signIn.accountId = ADMIN;
});

describe("a command from the web console", () => {
    it("is saved once with who sent it and the exact text, before it's sent", async () => {
        const services = fakeServices();

        expect(await run({ command: " /say a/b  " })).toEqual({ code: 200, status: "sent" });
        expect(services.asked()).toEqual(["save", "status", "command", "result"]);
        expect(services.log).toEqual([{ discord_id: ADMIN, command: " /say a/b  ", status: "sent" }]);
        expect(services.sent()).toEqual(["say a/b"]);
    });

    it("ignores a user ID in the request", async () => {
        const services = fakeServices();

        await run({ command: "/list", discord_id: MEMBER, thorny_id: 5, user: MEMBER });
        expect(services.calls[0].body).toEqual({ discord_id: ADMIN, command: "/list" });
    });

    it("goes by the account they signed in with, not by their profile", async () => {
        const services = fakeServices();
        signIn.session = { user: { id: "site-user", discord_id: ADMIN } };
        signIn.accountId = MEMBER;

        expect((await run({ command: "/op me" })).code).toBe(403);
        expect(services.log[0].discord_id).toBe(MEMBER);
    });

    it("is logged as rejected and not sent when they aren't allowed", async () => {
        const services = fakeServices();
        signIn.accountId = MEMBER;

        expect(await run({ command: "/op me" })).toMatchObject({ code: 403, status: "refused" });
        expect(services.log).toEqual([{ discord_id: MEMBER, command: "/op me", status: "rejected" }]);
        expect(services.asked()).toEqual(["save"]);
    });

    it("needs a sign-in", async () => {
        const services = fakeServices();
        signIn.session = null;

        expect((await run({ command: "/list" })).code).toBe(401);
        expect(services.asked()).toEqual([]);
    });

    it.each([{ command: "" }, { command: "  " }, { command: 5 }, {}, "not json"])("needs some text: %j", async (body) => {
        const services = fakeServices();

        expect((await run(body)).code).toBe(400);
        expect(services.asked()).toEqual([]);
    });

    it.each([
        ["NexusCore refuses it", Response.json({ detail: "no" }, { status: 500 })],
        ["NexusCore can't be reached", new TypeError("fetch failed")],
        ["the answer isn't a waiting entry", Response.json({ id: 1, status: "sent" })],
    ])("isn't sent when it can't be saved: %s", async (_case, save) => {
        const services = fakeServices({ save });

        expect(await run({ command: "/list" })).toMatchObject({ code: 503, status: "refused", error: expect.stringContaining("wasn't sent") });
        expect(services.asked()).toEqual(["save"]);
    });

    it.each([
        ["the server is stopped", { status: Response.json({ status: "stopped" }) }],
        ["Geode can't be reached", { status: new TypeError("fetch failed") }],
        ["Geode has a problem", { status: new Response(null, { status: 502 }) }],
        ["Geode refuses it", { command: new Response(null, { status: 400 }) }],
        ["Geode is gone by then", { command: Object.assign(new TypeError("fetch failed"), { cause: { code: "ECONNREFUSED" } }) }],
    ])("is failed when %s", async (_case, answers) => {
        const services = fakeServices(answers);

        expect(await run({ command: "/list" })).toMatchObject({ code: 502, status: "failed" });
        expect(services.log[0]).toMatchObject({ status: "failed", error: expect.any(String) });
    });

    it.each(["say hi\nop someone", "say hi\r\nop someone", "say hi\rop someone"])("is failed and not sent with a line break: %j", async (command) => {
        const services = fakeServices();

        expect((await run({ command })).status).toBe("failed");
        expect(services.log[0]).toMatchObject({ command, status: "failed" });
        expect(services.sent()).toEqual([]);
    });

    it.each([
        ["times out", new DOMException("The operation timed out", "TimeoutError")],
        ["drops the connection", Object.assign(new TypeError("fetch failed"), { cause: { code: "ECONNRESET" } })],
        ["crashes on it", new Response(null, { status: 500 })],
    ])("is unknown when Geode %s", async (_case, command) => {
        const services = fakeServices({ command });

        expect(await run({ command: "/list" })).toMatchObject({ code: 504, status: "unknown" });
        expect(services.log[0]).toMatchObject({ status: "unknown", error: expect.any(String) });
    });

    it("still says what happened when the result can't be saved", async () => {
        fakeServices({ result: new Response(null, { status: 500 }) });

        expect(await run({ command: "/list" })).toEqual({ code: 200, status: "sent" });
    });
});
