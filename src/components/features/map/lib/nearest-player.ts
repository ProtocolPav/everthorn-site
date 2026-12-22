import type { OnlineMember } from "@/api/nexuscore/model";

/** The online player closest to `center` (Minecraft `[x, z]`), preferring ones on the layer being viewed. */
export function nearestPlayer(players: OnlineMember[], [x, z]: number[], layer: string): OnlineMember | undefined {
    const distance = ({ location }: OnlineMember) => Math.hypot(location[0] - x, location[2] - z);
    const onLayer = players.filter((player) => player.dimension.replace("minecraft:", "") === layer);
    return (onLayer.length > 0 ? onLayer : players).reduce<OnlineMember | undefined>(
        (best, player) => (!best || distance(player) < distance(best) ? player : best),
        undefined,
    );
}
