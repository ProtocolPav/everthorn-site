import { useEffect, useState } from "react";
import { StaticMeshGradient } from "@paper-design/shaders-react";

import { GRAIN_MIXER, GRAIN_OVERLAY, paperParams } from "@/components/features/wiki/lib/paper-cover.ts";
import { drawnPaperCover, getPaperCover } from "@/components/features/wiki/lib/paper-cover-cache.ts";
import { useHydrated } from "@/hooks/use-hydrated.ts";
import { hasWebGl } from "@/lib/webgl.ts";

export interface PaperMeshProps {
    slug: string;
    category: string;
    className?: string;
    /**
     * Show the cover as an image drawn once per page in a worker, instead of a
     * live WebGL shader. Use for anything that repeats: cards, marquees, popups.
     */
    snapshot?: boolean;
}

/**
 * The cover of a wiki page without a cover image: a grainy mesh gradient whose
 * colours and shape come from the page's slug and category, so every page gets
 * its own and keeps it.
 *
 * Cards use the drawn image (`snapshot`), which costs no more than a photo to
 * scroll. The page header and the editor preview, shown one at a time, use the
 * live shader. Both draw the same picture.
 */
export function WikiPaperMesh({ slug, category, className, snapshot = false }: PaperMeshProps) {
    const params = paperParams(slug, category);
    const { colors } = params;
    // Without WebGL the live shader throws, so those browsers get the drawn image too
    const isHydrated = useHydrated();
    const isImage = snapshot || (isHydrated && !hasWebGl());
    const [image, setImage] = useState<string | undefined>(() => (isImage ? drawnPaperCover(slug, category) : undefined));

    useEffect(() => {
        if (!isImage) return;
        let current = true;
        setImage(drawnPaperCover(slug, category));
        void getPaperCover(slug, category).then((url) => {
            if (current) setImage(url);
        });
        return () => {
            current = false;
        };
    }, [isImage, slug, category]);

    // Shown until the cover is drawn: the same colours as a plain gradient.
    const placeholder = `linear-gradient(${params.rotation}deg, ${colors[0]}, ${colors[1]} 40%, ${colors[3]} 75%, ${colors[2]})`;

    return (
        <div
            className={className ?? "absolute inset-0 overflow-hidden"}
            style={{ background: placeholder }}
            aria-hidden
        >
            {isImage ? (
                image && <img src={image} alt="" decoding="async" className="absolute inset-0 size-full object-cover" />
            ) : isHydrated && (
                <StaticMeshGradient
                    colors={colors}
                    positions={params.positions}
                    waveX={params.waveX}
                    waveXShift={params.waveXShift}
                    waveY={params.waveY}
                    waveYShift={params.waveYShift}
                    mixing={0}
                    grainMixer={GRAIN_MIXER}
                    grainOverlay={GRAIN_OVERLAY}
                    rotation={params.rotation}
                    scale={params.scale}
                    offsetX={params.offsetX}
                    offsetY={params.offsetY}
                    width="100%"
                    height="100%"
                    fit="cover"
                    style={{ width: "100%", height: "100%" }}
                />
            )}
        </div>
    );
}
