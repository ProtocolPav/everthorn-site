import React from "react";

import type { MapEdits } from "@/components/features/map/hooks/use-map-edits.ts";
import type { Region } from "@/components/features/map/types";

type Changes = Partial<Region>;

/**
 * Changes a region from a form. `preview` shows a change on the map, `commit` saves what was previewed as one step in
 * the history, and `change` does both. A new region is only previewed: it's saved once, when it's added.
 */
export function useRegionDraft(region: Region, isNew: boolean, edits: MapEdits) {
    const [changes, setChanges] = React.useState<Changes>({});
    const pending = React.useRef<Changes>({});
    const originals = React.useRef<Changes>({});
    const latest = React.useRef(region);
    latest.current = region;

    const actions = React.useMemo(() => {
        const preview = (more: Changes) => {
            originals.current = { ...Object.fromEntries(Object.keys(more).map((key) => [key, latest.current[key as keyof Region]])), ...originals.current };
            pending.current = { ...pending.current, ...more };
            setChanges(pending.current);
            edits.previewRegion(latest.current.id, { ...latest.current, ...pending.current });
        };
        const commit = () => {
            if (isNew || Object.keys(pending.current).length === 0) return;
            const before = { ...latest.current, ...originals.current };
            const after = { ...latest.current, ...pending.current };
            after.name = after.name.trim() || before.name;
            pending.current = {};
            originals.current = {};
            setChanges({});
            // The history has to see the region from before the preview
            edits.previewRegion(before.id, before);
            if (JSON.stringify(after) !== JSON.stringify(before)) void edits.saveRegion(after, `Edit ${before.name}`);
        };
        const change = (more: Changes) => {
            preview(more);
            commit();
        };
        return { preview, commit, change };
    }, [edits, isNew]);

    // Whatever is still open is kept when another region is picked
    React.useEffect(() => actions.commit, [actions]);

    return { draft: { ...region, ...changes }, ...actions };
}

export type RegionDraft = ReturnType<typeof useRegionDraft>;
