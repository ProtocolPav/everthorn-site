import { PlayerHead, type PlayerHeadSize } from "@/components/admin/player-head.tsx";
import { useEverthornMember } from "@/hooks/use-everthorn-member.ts";
import { cn } from "@/lib/utils.ts";

/** Whoever is reading: a member's own Minecraft head, or Steve. */
export function ReaderHead({ size = 24, className }: { size?: PlayerHeadSize; className?: string }) {
    const { thornyUser } = useEverthornMember();
    return (
        <PlayerHead
            xuid={thornyUser?.xuid}
            name={thornyUser?.whitelist ?? thornyUser?.gamertag ?? "Steve"}
            size={size}
            className={cn("rounded-[5px] ring-2 ring-background", className)}
        />
    );
}
