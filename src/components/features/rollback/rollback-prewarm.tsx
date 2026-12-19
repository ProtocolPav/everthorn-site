import { useEffect } from "react";

import { ROLLBACK_OPENS_AT, ROLLBACK_SEASON_ENDS_AT } from "@/config/rollback.ts";
import { prewarmRollback } from "@/lib/rollback-server.ts";

const PREWARM_KEY = "rollback-prewarmed";
/** Staff can preview a week early, so prewarm for them too. */
const PREVIEW_MS = 7 * 86_400_000;

/**
 * Asks NexusCore to start building the visitor's Rollback once per browser
 * session, so it's ready by the time they open it. The server ignores
 * visitors who aren't signed in or can't open it yet.
 */
function RollbackPrewarm() {
    useEffect(() => {
        const now = Date.now();
        if (now < ROLLBACK_OPENS_AT - PREVIEW_MS || now >= ROLLBACK_SEASON_ENDS_AT) return;
        if (window.sessionStorage.getItem(PREWARM_KEY)) return;
        window.sessionStorage.setItem(PREWARM_KEY, "1");
        // Off the critical path: wait for the page to settle.
        const timer = window.setTimeout(() => void prewarmRollback().catch(() => undefined), 2500);
        return () => window.clearTimeout(timer);
    }, []);
    return null;
}

export { RollbackPrewarm };
