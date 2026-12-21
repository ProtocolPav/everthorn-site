/**
 * Minecraft dimensions, by the Bedrock ids NexusCore and the game send
 * ("minecraft:nether", not Java's "minecraft:the_nether").
 */
export const DIMENSIONS = [
    { value: "minecraft:overworld", label: "Overworld" },
    { value: "minecraft:nether", label: "Nether" },
    { value: "minecraft:the_end", label: "The End" },
] as const;

export type DimensionId = (typeof DIMENSIONS)[number]["value"];

export function isDimension(id: string | null | undefined): id is DimensionId {
    return DIMENSIONS.some((dimension) => dimension.value === id);
}

/** "Nether" for "minecraft:nether"; an unknown id without its namespace. */
export function dimensionLabel(id: string): string {
    return DIMENSIONS.find((dimension) => dimension.value === id)?.label ?? id.replace(/^minecraft:/, "");
}

/** The live map's layer for each dimension. */
const DIMENSION_LAYER: Record<DimensionId, string> = {
    "minecraft:overworld": "overworld",
    "minecraft:nether": "nether",
    "minecraft:the_end": "the_end",
};

/** The map layer that shows a dimension; the overworld for anything unknown. */
export function dimensionLayer(id: string | null | undefined): string {
    return isDimension(id) ? DIMENSION_LAYER[id] : "overworld";
}

/** The dimension a map layer shows. The subway layer is in the overworld. */
export function layerDimension(layer: string): DimensionId | undefined {
    if (layer === "subway") return "minecraft:overworld";
    return DIMENSIONS.find((dimension) => DIMENSION_LAYER[dimension.value] === layer)?.value;
}
