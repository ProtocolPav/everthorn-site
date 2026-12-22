/** Plans and meshes the block town off the main thread, so the page stays responsive while it loads. */
import { buildTown } from "@/components/features/landing-page/lib/town-build.ts";

const data = buildTown();
self.postMessage(data, {
    transfer: [data.town.vertices, data.water.vertices, data.house.vertices, data.ids.buffer, data.housedIds.buffer, data.light.sky.buffer, data.light.block.buffer] as ArrayBuffer[],
});
