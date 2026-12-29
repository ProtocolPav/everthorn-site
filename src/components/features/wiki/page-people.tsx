import { useQuery } from "@tanstack/react-query";

import type { UserOut } from "@/api/nexuscore/model";
import { cn } from "@/lib/utils.ts";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar.tsx";
import { PlayerHead } from "@/components/admin/player-head.tsx";
import { playerFromUser } from "@/components/admin/player-row.tsx";
import { getDiscordAvatar } from "@/components/features/wiki/server/discord-avatar.ts";

type PersonSize = "sm" | "md";

const discordSizes: Record<PersonSize, string> = {
    sm: "size-5",
    md: "size-6",
};

function displayName(user: Pick<UserOut, "username" | "gamertag" | "thorny_id">): string {
    return user.username ?? user.gamertag ?? `Player ${user.thorny_id}`;
}

/** A wiki author's Discord avatar, or their initials if they have never signed in to the site. */
function DiscordAvatar({ user, size = "md", className }: { user: UserOut; size?: PersonSize; className?: string }) {
    const avatar = useQuery({
        queryKey: ["discord-avatar", user.thorny_id],
        queryFn: () => getDiscordAvatar({ data: user.thorny_id }),
        staleTime: 60 * 60 * 1000,
    });
    const name = displayName(user);

    return (
        <Avatar className={cn("shrink-0 bg-muted", discordSizes[size], className)}>
            {avatar.data && <AvatarImage src={avatar.data} alt={`${name}'s avatar`} />}
            <AvatarFallback className={cn("bg-muted text-muted-foreground uppercase", size === "sm" ? "text-[9px]" : "text-[10px]")}>
                {name.slice(0, 2)}
            </AvatarFallback>
        </Avatar>
    );
}

/** Who wrote a wiki page: their Discord avatar and name. */
function WikiAuthor({ user, size = "md", className }: { user: UserOut; size?: PersonSize; className?: string }) {
    return (
        <span className={cn("inline-flex min-w-0 items-center gap-1.5", className)}>
            <DiscordAvatar user={user} size={size} />
            <span className="truncate">{displayName(user)}</span>
        </span>
    );
}

/** Who leads a project: their Minecraft head and name, as in the admin. */
function ProjectLead({ user, size = "md", className }: { user: UserOut; size?: PersonSize; className?: string }) {
    const player = playerFromUser(user);

    return (
        <span className={cn("inline-flex min-w-0 items-center gap-1.5", className)}>
            <PlayerHead xuid={player.xuid} name={player.name} size={size === "sm" ? 20 : 24} patron={player.patron} />
            <span className="truncate">{player.name}</span>
        </span>
    );
}

export { DiscordAvatar, ProjectLead, WikiAuthor, displayName };
