import React from "react";

import shopPin from "/map/pins/shop.png";
import relicPin from "/map/pins/relic.png";
import farmPin from "/map/pins/farm.png";
import type { Toggle } from "@/components/features/map/types";
import { PinCard } from "@/components/features/map/pins/pin-card.tsx";
import { WikiArticleCardBySlug } from "@/components/features/wiki/article-card.tsx";
import type { PinOut } from "@/api/nexuscore/model";
import { createMarkerIconStyle } from "@/components/features/map/lib/styles.tsx";
import { LABEL_PRIORITY } from "@/components/features/map/core/layer-order.ts";
import { MapMarker } from "@/components/features/map/core/map-marker.tsx";

// Pin images are 64×64, anchored at their bottom-center
const BOTTOM_CENTER: [number, number] = [0.5, 1];

const shop_style = createMarkerIconStyle(shopPin, { size: [25.6, 25.6], anchor: BOTTOM_CENTER }); // 0.4×
const farm_style = createMarkerIconStyle(farmPin, { size: [25.6, 25.6], anchor: BOTTOM_CENTER }); // 0.4×
const relic_style = createMarkerIconStyle(relicPin, { size: [22.4, 22.4], anchor: BOTTOM_CENTER }); // 0.35×

function get_style(pin: PinOut) {
    switch (pin.pin_type) {
        case "shop":
            return shop_style;
        case "farm":
            return farm_style;
        default:
            return relic_style;
    }
}

function get_priority(pin: PinOut) {
    switch (pin.pin_type) {
        case "shop":
            return LABEL_PRIORITY.shops;
        case "farm":
            return LABEL_PRIORITY.farms;
        default:
            return LABEL_PRIORITY.landmarks;
    }
}

const PinMarker = React.memo(function PinMarker({
    pin,
    kind,
    projectSlug,
}: {
    pin: PinOut;
    kind: string;
    /** The wiki page of the project this pin stands for. */
    projectSlug?: string;
}) {
    return (
        <MapMarker
            id={`pin:${pin.id}`}
            kind={kind}
            x={pin.coordinates[0]}
            z={pin.coordinates[2]}
            style={get_style(pin)}
            label={pin.name}
            labelPriority={get_priority(pin)}
            labelOffset={[-12, -11]}
            popup={
                <div className="w-72">
                    {projectSlug ? <WikiArticleCardBySlug slug={projectSlug} /> : <PinCard pin={pin} />}
                </div>
            }
        />
    );
});

/** Pin markers (landmarks, farms, shops). Render inside a vector or cluster layer. */
export const PinLayer = React.memo(
    ({
        pins,
        toggle,
        currentlayer,
        projectSlugs,
    }: {
        pins: PinOut[];
        toggle: Toggle;
        currentlayer: string;
        /** Wiki pages of linked projects, by pin id. */
        projectSlugs: Map<number, string>;
    }) => {
        if (!toggle.visible) return null;

        const filtered_pins = pins.filter((pin) => pin.dimension === `minecraft:${currentlayer}`);

        return (
            <>
                {filtered_pins.map((pin) => (
                    <PinMarker key={pin.id} pin={pin} kind={toggle.id} projectSlug={projectSlugs.get(pin.id)} />
                ))}
            </>
        );
    },
);

PinLayer.displayName = "PinLayer";
