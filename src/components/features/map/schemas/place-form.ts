import { z } from "zod";

/** What every place on the map has. */
export const placeFormSchema = z.object({
    name: z.string().trim().min(1, "Give it a name"),
    description: z.string(),
    dimension: z.string().min(1),
    coordinates: z.array(z.number({ error: "Fill in X, Y and Z" })).length(3, "Fill in X, Y and Z"),
});
export type PlaceFormValues = z.infer<typeof placeFormSchema>;
