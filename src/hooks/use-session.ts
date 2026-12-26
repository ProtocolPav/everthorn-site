import { useHydrated } from "@/hooks/use-hydrated.ts";
import { authClient } from "@/lib/auth-client.ts";

/**
 * Who is signed in, for anything drawn on a page the server renders. The session can arrive before React has taken over
 * the server's HTML, which was made without one, so it counts as loading until then. Otherwise the two differ and React
 * builds the whole page again (error #418).
 */
export function useSession() {
    const { data, isPending } = authClient.useSession();
    const isHydrated = useHydrated();

    return {
        data: isHydrated ? data : null,
        isPending: !isHydrated || isPending,
    };
}
