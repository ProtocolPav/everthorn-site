import type OlMap from "ol/Map";
import TileLayer from "ol/layer/Tile";
import type RenderEvent from "ol/render/Event";

const frozen = new WeakMap<OlMap, HTMLCanvasElement>();
const FORGET_AFTER_MS = 1000;

/**
 * Takes a picture of the map as it is now, without its pins. The next layer that flows in does so over this
 * picture. So the camera can jump to another place, like when a player it follows takes a portal, without
 * the old layer visibly jumping too.
 */
export function freezeGround(map: OlMap): void {
    const ground = map.getAllLayers().filter((layer) => layer instanceof TileLayer).at(-1);
    if (!ground) return;
    const copy = (event: RenderEvent) => {
        const { canvas } = event.context as CanvasRenderingContext2D;
        const picture = document.createElement("canvas");
        picture.width = canvas.width;
        picture.height = canvas.height;
        picture.getContext("2d")?.drawImage(canvas, 0, 0);
        frozen.set(map, picture);
        setTimeout(() => {
            if (frozen.get(map) === picture) frozen.delete(map);
        }, FORGET_AFTER_MS);
    };
    ground.once("postrender", copy);
    // Or its last drawing would be kept, without this event
    ground.changed();
    map.renderSync();
    ground.un("postrender", copy);
}

export function takeFrozenGround(map: OlMap): HTMLCanvasElement | undefined {
    const picture = frozen.get(map);
    // Not right away: React's strict mode sets the layer up twice in a row
    setTimeout(() => {
        if (frozen.get(map) === picture) frozen.delete(map);
    });
    return picture;
}
