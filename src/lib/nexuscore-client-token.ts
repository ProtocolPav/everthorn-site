/** A NexusCore token for this site's key. Server only: it reads the key's secret. */
export interface NexuscoreClientToken {
    value: string
    expiresAt: number
    /** What it can do, which is less than asked for when the key itself doesn't have a scope. */
    scopes: string[]
}

export async function requestNexuscoreToken(scopes: readonly string[]): Promise<NexuscoreClientToken> {
    const res = await fetch(`${import.meta.env.VITE_NEXUSCORE_API_URL}/auth/token`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
            grant_type: 'client_credentials',
            client_id: process.env.NEXUSCORE_CLIENT_ID!,
            client_secret: process.env.NEXUSCORE_CLIENT_SECRET!,
            scope: scopes.join(' '),
        }),
        signal: AbortSignal.timeout(10_000),
    })
    if (!res.ok) throw new Error(`NexusCore refused the site's key with status ${res.status}`)

    const data = await res.json()
    return {
        value: data.access_token,
        expiresAt: Date.now() + data.expires_in * 1000,
        scopes: data.scope ?? [],
    }
}

/** Whether a token still works for at least another minute. */
export function isFresh(token: NexuscoreClientToken | null): token is NexuscoreClientToken {
    return token !== null && Date.now() < token.expiresAt - 60_000
}
