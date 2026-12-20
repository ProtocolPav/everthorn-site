import { CopyIcon } from "@phosphor-icons/react";
import { toast } from "sonner";

import type { UserOut } from "@/api/nexuscore/model";
import { Button } from "@/components/ui/button.tsx";
import { AdminCard } from "@/components/admin/card.tsx";
import { PlayerHead } from "@/components/admin/player-head.tsx";
import { playerFromUser } from "@/components/admin/player-row.tsx";
import { RoleTag, Tag } from "@/components/admin/tag.tsx";

/** Name, tags, @gamertag, ThornyID and slogan. Dates live in the chips and Account. */
export function PlayerHeader({ user, online }: { user: UserOut; online: boolean }) {
    const player = playerFromUser(user);

    async function copyThornyId() {
        await navigator.clipboard.writeText(String(user.thorny_id));
        toast.success("ThornyID copied");
    }

    return (
        <AdminCard className="flex-row items-center gap-4 p-4">
            <PlayerHead xuid={player.xuid} name={player.name} size={72} online={online} patron={player.patron} />
            <div className="flex min-w-0 flex-col gap-1.5">
                <div className="flex flex-wrap items-center gap-2">
                    <h2 className="truncate text-xl leading-7 font-bold">{player.name}</h2>
                    {online && (
                        <Tag tone="green" dot>
                            Online
                        </Tag>
                    )}
                    {!user.active && <Tag>Left the server</Tag>}
                    <RoleTag role={user.role} />
                </div>
                <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
                    <span className="rounded-md bg-row px-2 py-0.5">{user.gamertag ? `@${user.gamertag}` : "no gamertag yet"}</span>
                    <span className="inline-flex items-center gap-1 rounded-md bg-row py-0.5 pr-0.5 pl-2">
                        ThornyID
                        <span className="font-mono text-foreground">{user.thorny_id}</span>
                        <Button variant="ghost" size="icon-sm" className="size-5" onClick={copyThornyId} aria-label="Copy ThornyID">
                            <CopyIcon className="size-3" />
                        </Button>
                    </span>
                </div>
                {user.profile?.slogan && <p className="text-sm text-muted-foreground italic">“{user.profile.slogan}”</p>}
            </div>
        </AdminCard>
    );
}
