type ItemTexturesModule = {
    items?: Record<string, { texture?: string }>;
};

let textures: ItemTexturesModule = { items: {} };
try {
    textures = await import(`minecraft-textures/dist/textures/json/26.1.id.json`) as ItemTexturesModule;
} catch {
    console.warn("Failed to load minecraft textures");
}

/** The item's texture as a data URL, or null if unknown. */
export function getItemTexture(itemId: string | null | undefined): string | null {
    if (!itemId) return null;
    return textures.items?.[itemId]?.texture ?? null;
}
