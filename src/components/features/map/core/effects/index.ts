import type { EffectCode } from "@/components/features/map/core/effects/effect-code.ts";
import { FUN_CODE } from "@/components/features/map/core/effects/fun.ts";
import { MOOD_CODE } from "@/components/features/map/core/effects/moods.ts";
import { NATURE_CODE } from "@/components/features/map/core/effects/nature.ts";
import { NIGHT_CODE } from "@/components/features/map/core/effects/nights.ts";
import { OMEN_CODE } from "@/components/features/map/core/effects/omens.ts";
import { SEASON_CODE } from "@/components/features/map/core/effects/seasons.ts";
import { effectOf, type EffectId } from "@/components/features/map/lib/effects.ts";

const CODE: Record<EffectId, EffectCode> = { ...SEASON_CODE, ...MOOD_CODE, ...FUN_CODE, ...NIGHT_CODE, ...NATURE_CODE, ...OMEN_CODE };

const titled = (id: string) => id[0].toUpperCase() + id.slice(1);
/** What the shader calls the amount of an effect, and where its flocks or fireworks are. */
export const amountName = (id: EffectId) => `uAmount${titled(id)}`;
export const lapsName = (id: EffectId) => `uLaps${titled(id)}`;

/** The pieces of these effects, ready to be put into the shader. */
export function effectPieces(ids: readonly EffectId[]) {
    const piece = (part: "shape" | "cloud" | "ground" | "sky") =>
        ids
            .filter((id) => CODE[id][part])
            .map((id) => `{ float amount = ${amountName(id)}; if (amount > 0.0) { ${CODE[id][part]} } }`)
            .join("\n");
    return {
        uniforms: ids
            .map((id) => {
                const { laps } = effectOf(id);
                return `uniform float ${amountName(id)};${laps ? `\nuniform vec4 ${lapsName(id)}[${laps.slots * (laps.keepsSize ? 2 : 1)}];` : ""}`;
            })
            .join("\n"),
        // Several effects may use the same ones
        functions: [...new Set([...ids.map((id) => CODE[id].shared ?? ""), ...ids.map((id) => CODE[id].functions ?? "")])].join("\n"),
        shape: piece("shape"),
        cloud: piece("cloud"),
        ground: piece("ground"),
        sky: piece("sky"),
    };
}
