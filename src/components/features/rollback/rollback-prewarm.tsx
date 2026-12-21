import { useEffect } from "react";

import { ROLLBACK_OPENS_AT, ROLLBACK_SEASON_ENDS_AT } from "@/components/features/rollback/config.ts";
import { authClient } from "@/lib/auth-client.ts";
import { prewarmRollback } from "@/components/features/rollback/server/rollback-server.ts";

const PREWARM_KEY = "rollback-prewarmed";
/** Staff can preview a week early, so prewarm for them too. */
const PREVIEW_MS = 7 * 86_400_000;

/**
 * Asks NexusCore to start building the visitor's Rollback once per browser
 * session, so it's ready by the time they open it. Waits until the visitor
 * is signed in, so logging in partway through a visit still prewarms.
 */
function RollbackPrewarm() {
    const { data: session } = authClient.useSession();
    const signedIn = Boolean(session?.user);

    useEffect(() => {
        if (!signedIn) return;
        const now = Date.now();
        if (now < ROLLBACK_OPENS_AT - PREVIEW_MS || now >= ROLLBACK_SEASON_ENDS_AT) return;
        if (window.sessionStorage.getItem(PREWARM_KEY)) return;
        // Off the critical path: wait for the page to settle.
        const timer = window.setTimeout(() => {
            window.sessionStorage.setItem(PREWARM_KEY, "1");
            void prewarmRollback().catch(() => undefined);
        }, 2500);
        return () => window.clearTimeout(timer);
    }, [signedIn]);
    return null;
}

export { RollbackPrewarm };
