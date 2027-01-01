const TIMEOUT = 30_000;

/** What a proxy answers when Geode itself didn't. */
const NO_ANSWER = [502, 503, 504, 520, 521, 522, 523, 524];

/** A request that Geode refused, or didn't answer. */
export class GeodeError extends Error {
    /** Null when there was no answer at all. */
    readonly status: number | null;

    constructor(status: number | null) {
        super(status === null ? "Geode didn't answer" : `Geode answered with status ${status}`);
        this.status = status;
    }
}

/** Asks Geode to do something. Throws a GeodeError when it won't, or when it takes longer than `timeout` ms to answer. */
export async function postToGeode(path: string, { body, timeout = TIMEOUT }: { body?: unknown; timeout?: number } = {}): Promise<void> {
    let response: Response;
    try {
        response = await fetch(`/api/geode${path}`, {
            method: "POST",
            body: body === undefined ? undefined : JSON.stringify(body),
            headers: body === undefined ? undefined : { "Content-Type": "application/json" },
            signal: AbortSignal.timeout(timeout),
        });
    } catch {
        throw new GeodeError(null);
    }
    if (!response.ok) throw new GeodeError(NO_ANSWER.includes(response.status) ? null : response.status);
}

/** Why a request failed and what to do about it, and whether it may have worked anyway. */
export function explainFailure(error: unknown): { reason: string; isUncertain: boolean } {
    const status = error instanceof GeodeError ? error.status : null;
    if (status === null) {
        return { reason: "It may still be working on it. Check the console before you try again.", isUncertain: true };
    }
    if (status === 409) {
        return { reason: "Geode is busy with an update or something else. Try again when that's done.", isUncertain: false };
    }
    return { reason: "Geode couldn't do it right now. The console may say why.", isUncertain: false };
}
