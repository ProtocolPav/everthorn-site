import { dimensionLayer } from "@/lib/dimensions.ts";

interface MapLinkOptions {
    /** On the scale of the `?zoom=` link (-5 to 6). */
    zoom?: number;
    /** Opens the Map Editor in this mode, instead of the public map. */
    editor?: "pan" | "move";
    /** A layer that isn't a dimension's own, such as the one underground. */
    layer?: string;
}

/** Opens the map on this spot. The layer is always there: without it, visitors get the one they saved. */
export function mapLink([x, , z]: number[], dimension: string | null | undefined, { zoom = 3, editor, layer = dimensionLayer(dimension) }: MapLinkOptions = {}): string {
    const link = `${editor ? "/admin/map" : "/map"}?x=${Math.round(x)}&z=${Math.round(z)}&zoom=${zoom}&layer=${layer}`;
    return editor ? `${link}&mode=${editor}` : link;
}
