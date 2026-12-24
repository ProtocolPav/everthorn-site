import { z } from "zod";

/** Where a link opens the map. `zoom` is on the old Leaflet scale. */
export const mapSearchSchema = z.object({
    x: z.number().optional(),
    z: z.number().optional(),
    zoom: z.number().min(-5).max(6).optional(),
    layer: z.string().optional(),
});

/** The Map Editor's link also says which mode it starts in. */
export const mapEditorSearchSchema = mapSearchSchema.extend({ mode: z.enum(["pan", "move", "sky"]).optional().catch(undefined) });
