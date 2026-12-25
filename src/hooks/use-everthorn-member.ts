// hooks/use-everthorn-member.ts
import { useLookupUserV1GuildsMeUsersLookupGet } from "@/api/nexuscore/users/users.ts";
import { useHydrated } from "@/hooks/use-hydrated.ts";
import { authClient } from "@/lib/auth-client";

export function useEverthornMember() {
    const { data: session, isPending: isSessionLoading } = authClient.useSession();
    // The session can arrive before React has taken over the server's HTML. The first render has to match that HTML
    // (nobody known yet), or React leaves the server's classes in place: a button hidden while loading stays hidden.
    const isHydrated = useHydrated();

    const discordId = session?.user?.discord_id as unknown as number;

    const { data: thornyUser, isLoading, error } = useLookupUserV1GuildsMeUsersLookupGet(
        { discord_id: discordId ?? 0 },
        {
            query: {
                enabled: !!discordId,
            }
        }
    );

    return {
        isMember: isHydrated && !!thornyUser,
        isCM: isHydrated && (thornyUser?.role === "Community Manager" || thornyUser?.role === "Owner"),
        isPatron: thornyUser?.patron,
        thornyUser,
        isLoading: !isHydrated || isSessionLoading || isLoading,
        error,
    };
}