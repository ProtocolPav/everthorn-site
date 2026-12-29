import { MapPinIcon, PushPinIcon, StorefrontIcon, TreeIcon, type Icon } from "@phosphor-icons/react";

import type { PinOut } from "@/api/nexuscore/model";
import { cn } from "@/lib/utils.ts";
import { formatCoordinates } from "@/lib/projects.ts";
import { Card } from "@/components/ui/card.tsx";
import { CopyButton } from "@/components/admin/copy-button.tsx";
import { Tag } from "@/components/admin/tag.tsx";
import { WikiPaperMesh } from "@/components/features/wiki/paper-mesh-gradient.tsx";

interface PinKind {
    label: string;
    icon: Icon;
    tint: string;
}

const PIN_KINDS: Record<string, PinKind> = {
    relic: { label: "Landmark", icon: MapPinIcon, tint: "bg-amber-500/15 text-amber-700 dark:text-amber-300" },
    shop: { label: "Shop", icon: StorefrontIcon, tint: "bg-cyan-500/15 text-cyan-700 dark:text-cyan-300" },
    farm: { label: "Farm", icon: TreeIcon, tint: "bg-rose-500/15 text-rose-700 dark:text-rose-300" },
};

const OTHER_KIND: PinKind = { label: "Place", icon: PushPinIcon, tint: "bg-muted text-muted-foreground" };

/**
 * TEMPORARY: a copy of `WikiArticleCard` (features/wiki/article-card.tsx) for landmarks, shops and farms,
 * which can't have a wiki page yet. Once the API links pins to pages (request 15 in
 * docs/api/nexuscore-requests.md), delete this file and show `WikiArticleCardBySlug`, as projects do.
 */
function PinCard({ pin, className }: { pin: PinOut; className?: string }) {
    const kind = PIN_KINDS[pin.pin_type] ?? OTHER_KIND;
    const KindIcon = kind.icon;

    return (
        <Card className={cn("relative overflow-hidden bg-black border-0 p-0 aspect-4/3 h-full", className)}>
            <WikiPaperMesh slug={`pin-${pin.id}`} category={pin.pin_type} snapshot />

            <div className="absolute inset-0 bg-linear-to-t from-black/95 via-black/65 via-[6rem] to-transparent to-[12rem]" />

            <div className="dark absolute inset-x-3 top-3 flex items-start">
                <span className="inline-flex rounded-sm bg-row">
                    <Tag className={kind.tint} icon={<KindIcon weight="bold" className="size-3" />}>
                        {kind.label}
                    </Tag>
                </span>
            </div>

            <div className="absolute bottom-0 left-0 right-0 p-4">
                <h3 className="font-almendra font-normal text-xl leading-snug text-white mb-1.5 line-clamp-2 [word-spacing:0.1em] drop-shadow-[0_1px_3px_rgba(0,0,0,0.6)]">
                    {pin.name}
                </h3>

                {/* More lines than the wiki card: there is no page to read the rest on */}
                <p className="text-xs text-white/70 line-clamp-4 leading-relaxed mb-2 drop-shadow-[0_1px_2px_rgba(0,0,0,0.5)]">
                    {pin.description}
                </p>

                <div className="flex items-center gap-1 text-white/85">
                    <span className="font-mono text-xs tabular-nums">{formatCoordinates(pin.coordinates)}</span>
                    <CopyButton
                        value={pin.coordinates.map((value) => Math.round(value)).join(" ")}
                        label="Coordinates"
                        className="text-white/70 hover:bg-white/15 hover:text-white dark:hover:bg-white/15"
                    />
                </div>
            </div>
        </Card>
    );
}

export { PinCard };
