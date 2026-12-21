import { createServerFn } from "@tanstack/react-start";
import { getRequestHeaders } from "@tanstack/react-start/server";

import { ROLLBACK_STAFF_ROLES, ROLLBACK_YEAR, isRollbackOpen } from "@/components/features/rollback/config.ts";
import { getNexuscoreToken } from "@/lib/nexuscore-token.ts";
import type {
    BannerOut,
    RollbackPlayerOut,
    RollbackResult,
    RollbackServerOut,
    RollbackStatusOut,
    TitleOut,
} from "@/components/features/rollback/types";
import type { UserOut } from "@/api/nexuscore/model";

/** The signed-in player's Rollback, plus their XUID for the player head. */
interface MyRollback extends RollbackPlayerOut {
    xuid: string | null;
}

/** What anyone can see of a player's Rollback once they've finished it. */
interface SharedRollback {
    gamertag: string;
    xuid: string | null;
    title: TitleOut;
    banner: BannerOut;
    hours: number;
    blocks: number;
    deaths: number;
    longest_daily_streak: number;
}

interface Member {
    user: UserOut;
}

type NexuscoreResponse<T> = { status: 200; body: T } | { status: 202; body: RollbackStatusOut } | { status: number; body: null };

const BASE = () => `/v1/guilds/me/rollback/${ROLLBACK_YEAR}`;

async function nexuscore<T>(path: string, init?: RequestInit): Promise<NexuscoreResponse<T>> {
    const token = await getNexuscoreToken();
    const response = await fetch(`${import.meta.env.VITE_NEXUSCORE_API_URL}${path}`, {
        ...init,
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}`, ...init?.headers },
    });
    if (response.status === 200 || response.status === 202) {
        return { status: response.status, body: await response.json() } as NexuscoreResponse<T>;
    }
    return { status: response.status, body: null };
}

async function findUser(params: { discord_id?: string; gamertag?: string }): Promise<UserOut | null> {
    const query = new URLSearchParams(params as Record<string, string>);
    const result = await nexuscore<UserOut>(`/v1/guilds/me/users/lookup?${query}`);
    return result.status === 200 ? (result.body as UserOut) : null;
}

/** The Everthorn member behind the current Discord login, or why there isn't one. */
async function currentMember(): Promise<Member | "signed-out" | "not-member"> {
    const { auth } = await import("@/lib/auth.ts");
    const session = await auth.api.getSession({ headers: getRequestHeaders() as unknown as Headers });
    const discordId = (session?.user as { discord_id?: string } | undefined)?.discord_id;
    if (!session || !discordId) return "signed-out";
    const user = await findUser({ discord_id: discordId });
    return user ? { user } : "not-member";
}

function isStaff(user: UserOut): boolean {
    return ROLLBACK_STAFF_ROLES.includes(user.role ?? "");
}

function canOpen(user: UserOut): boolean {
    return isRollbackOpen() || isStaff(user);
}

function pending(body: RollbackStatusOut | null): RollbackResult<never> {
    if (!body) return { state: "unavailable" };
    // A failed compute stops here so the page can say so instead of polling forever.
    if (body.status === "failed") return { state: "failed", error: body.error ?? null };
    return { state: "pending", status: body };
}

/** The signed-in player's own Rollback. Asking for it also queues the compute. */
const getMyRollback = createServerFn({ method: "GET" }).handler(async (): Promise<RollbackResult<MyRollback>> => {
    // Before opening, say so up front: no login needed to see "coming soon".
    const member = await currentMember();
    if (!isRollbackOpen() && (typeof member === "string" || !isStaff(member.user))) return { state: "not-open" };
    if (typeof member === "string") return { state: member };
    if (!canOpen(member.user)) return { state: "not-open" };

    const result = await nexuscore<RollbackPlayerOut>(`${BASE()}/users/${member.user.thorny_id}`);
    if (result.status === 200) {
        return { state: "ready", data: { ...(result.body as RollbackPlayerOut), xuid: member.user.xuid ?? null } };
    }
    return result.status === 202 ? pending(result.body as RollbackStatusOut) : { state: "unavailable" };
});

/**
 * Starts computing the signed-in player's Rollback ahead of time, so it's ready
 * when they open it. Fire and forget: errors are swallowed.
 */
const prewarmRollback = createServerFn({ method: "POST" }).handler(async (): Promise<void> => {
    try {
        const member = await currentMember();
        if (typeof member === "string" || !canOpen(member.user)) return;
        await nexuscore(`${BASE()}/users/${member.user.thorny_id}/compute`, { method: "POST" });
    } catch {
        // Prewarming is only an optimisation.
    }
});

const recordRollbackView = createServerFn({ method: "POST" })
    .inputValidator((event: unknown) => {
        if (event !== "opened" && event !== "completed" && event !== "shared") throw new Error("Unknown view event");
        return event;
    })
    .handler(async ({ data: event }): Promise<void> => {
        const member = await currentMember();
        if (typeof member === "string") return;
        await nexuscore(`${BASE()}/users/${member.user.thorny_id}/view`, {
            method: "POST",
            body: JSON.stringify({ event }),
        });
    });

/** Server totals and the Hall of Banners. Signed-in members only, like the player's own Rollback. */
const getRollbackServer = createServerFn({ method: "GET" }).handler(async (): Promise<RollbackResult<RollbackServerOut>> => {
    const member = await currentMember();
    if (typeof member === "string") return { state: member };
    if (!canOpen(member.user)) return { state: "not-open" };

    const result = await nexuscore<RollbackServerOut>(BASE());
    if (result.status === 200) return { state: "ready", data: result.body as RollbackServerOut };
    return result.status === 202 ? pending(result.body as RollbackStatusOut) : { state: "unavailable" };
});

/**
 * Any player's Rollback, for staff previewing from the admin panel. Asking
 * for it queues the compute like the player's own visit would, but doesn't
 * record a view, so the player's own "opened" and "completed" stay theirs.
 */
const getRollbackPreview = createServerFn({ method: "GET" })
    .inputValidator((thornyId: unknown) => {
        if (typeof thornyId !== "number" || !Number.isInteger(thornyId) || thornyId <= 0) throw new Error("Bad thorny_id");
        return thornyId;
    })
    .handler(async ({ data: thornyId }): Promise<RollbackResult<MyRollback>> => {
        const member = await currentMember();
        if (typeof member === "string") return { state: member };
        if (!isStaff(member.user)) return { state: "unavailable" };

        const [result, user] = await Promise.all([
            nexuscore<RollbackPlayerOut>(`${BASE()}/users/${thornyId}`),
            nexuscore<UserOut>(`/v1/guilds/me/users/${thornyId}`),
        ]);
        if (result.status === 200) {
            const xuid = user.status === 200 ? ((user.body as UserOut).xuid ?? null) : null;
            return { state: "ready", data: { ...(result.body as RollbackPlayerOut), xuid } };
        }
        return result.status === 202 ? pending(result.body as RollbackStatusOut) : { state: "unavailable" };
    });

/**
 * A player's share card for /rollback/u/$gamertag. Public, but only once that
 * player has finished their own Rollback; otherwise it looks like it doesn't exist.
 */
/**
 * What anyone may see of a player's Rollback: only once Rollback is open and
 * the player has finished theirs. Null otherwise, so it looks like it doesn't
 * exist. Reads with queue=false, so visitors never start a compute.
 */
async function loadSharedRollback(gamertag: string): Promise<SharedRollback | null> {
    if (!isRollbackOpen()) return null;
    const user = await findUser({ gamertag });
    if (!user) return null;
    const result = await nexuscore<RollbackPlayerOut>(`${BASE()}/users/${user.thorny_id}?queue=false`);
    if (result.status !== 200) return null;

    const rollback = result.body as RollbackPlayerOut;
    if (!rollback.view.completed_at) return null;
    return {
        gamertag: user.gamertag ?? gamertag,
        xuid: user.xuid ?? null,
        title: rollback.title,
        banner: rollback.banner,
        hours: Math.round(rollback.data.playtime.total_seconds / 3600),
        blocks: rollback.data.mining.blocks_mined,
        deaths: rollback.data.deaths.deaths,
        longest_daily_streak: rollback.data.quests.longest_daily_streak,
    };
}

/** Xbox gamertags: up to 32 letters, digits, spaces and a few symbols. */
const GAMERTAG = /^[\p{L}\p{N} _.'#-]{1,32}$/u;

function isGamertag(gamertag: unknown): gamertag is string {
    return typeof gamertag === "string" && GAMERTAG.test(gamertag);
}

function validGamertag(gamertag: unknown): string {
    if (!isGamertag(gamertag)) throw new Error("Bad gamertag");
    return gamertag;
}

/** A player's share card for /rollback/u/$gamertag. */
const getSharedRollback = createServerFn({ method: "GET" })
    .inputValidator(validGamertag)
    .handler(async ({ data: gamertag }): Promise<SharedRollback | null> => loadSharedRollback(gamertag));

export {
    getMyRollback,
    getRollbackPreview,
    getRollbackServer,
    getSharedRollback,
    isGamertag,
    loadSharedRollback,
    prewarmRollback,
    recordRollbackView,
};
export type { MyRollback, SharedRollback };
