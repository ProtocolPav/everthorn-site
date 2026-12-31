/**
 * The Discord ID of whoever is signed in, or null when nobody is. Server only.
 *
 * It comes from the Discord account they signed in with, so use this rather than
 * the copy on their profile for anything that depends on who someone is.
 */
export async function signedInDiscordId(headers: Headers): Promise<string | null> {
    const { auth, authDatabase } = await import("@/lib/auth.ts");
    const session = await auth.api.getSession({ headers });
    if (!session) return null;

    const accounts = await authDatabase.query<{ accountId: string }>(
        `SELECT "accountId" FROM account WHERE "userId" = $1 AND "providerId" = 'discord' ORDER BY "createdAt" LIMIT 1`,
        [session.user.id],
    );
    return accounts.rows[0]?.accountId ?? null;
}
