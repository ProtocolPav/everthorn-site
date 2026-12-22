import { dimensionLayer } from "@/lib/dimensions.ts";

interface MapLinkOptions {
    /** On the scale of the `?zoom=` link (-5 to 6). */
    zoom?: number;
    /** Opens the Map Editor instead of the public map. */
    editor?: boolean;
}

/** Opens the map on this spot. The layer is always there: without it, visitors get the one they saved. */
export function mapLink([x, , z]: number[], dimension: string | null | undefined, { zoom = 3, editor = false }: MapLinkOptions = {}): string {
    return `${editor ? "/admin/map" : "/map"}?x=${Math.round(x)}&z=${Math.round(z)}&zoom=${zoom}&layer=${dimensionLayer(dimension)}`;
}
