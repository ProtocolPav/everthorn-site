import { z } from "zod";

/** Where a link opens the map. `zoom` is on the old Leaflet scale. */
export const mapSearchSchema = z.object({
    x: z.number().optional(),
    z: z.number().optional(),
    zoom: z.number().min(-5).max(6).optional(),
    layer: z.string().optional(),
});
