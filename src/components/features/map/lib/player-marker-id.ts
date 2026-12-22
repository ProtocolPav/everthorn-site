import type { OnlineMember } from "@/api/nexuscore/model";

/** A player's marker on the map. While it's the selected one, the map follows them. */
export function playerMarkerId({ thorny_id }: Pick<OnlineMember, "thorny_id">): string {
    return `player:${thorny_id}`;
}
