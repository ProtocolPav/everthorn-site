import { useQuery } from "@tanstack/react-query";

import { MAP_REGIONS } from "@/components/features/map/config/preview-places.ts";
import type { Region } from "@/components/features/map/types";

export const MAP_REGIONS_KEY = ["map-regions"];

const NO_REGIONS: Region[] = [];

/**
 * The world's regions.
 *
 * TODO: The API has none yet (request 20 in docs/api/nexuscore-requests.md), so these are the made-up ones and
 * changes to them last until the page reloads. Load them here once it does, and save them in `use-map-edits.ts`.
 */
export function useMapRegions(): Region[] {
    const { data } = useQuery({ queryKey: MAP_REGIONS_KEY, queryFn: () => MAP_REGIONS, initialData: MAP_REGIONS, staleTime: Infinity, gcTime: Infinity });
    return data ?? NO_REGIONS;
}
