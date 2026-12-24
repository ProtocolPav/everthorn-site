import { useGetWorldV1GuildsMeWorldsGet } from "@/api/nexuscore/worlds/worlds.ts";
import { borderRadius } from "@/components/features/map/lib/world-border.ts";

/** The End's border grows while people play. */
const REFRESH_MS = 60_000;

/** Blocks from spawn to the border of what a map layer shows. Undefined until it's known. */
export function useWorldBorder(layer: string): number | undefined {
    const { data, failureCount } = useGetWorldV1GuildsMeWorldsGet({ query: { refetchInterval: REFRESH_MS } });
    // The first failure is enough to go on with the fallback. It keeps trying meanwhile
    return data || failureCount > 0 ? borderRadius(data, layer) : undefined;
}
