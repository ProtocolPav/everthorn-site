import React from "react";
import { RFeature, RLayerVector } from "rlayers";
import { MultiPolygon, Point } from "ol/geom";

import questPin from "/map/pins/quest.png";
import { NEW_REGION } from "@/components/features/map/config/region-looks.ts";
import { LABEL_PRIORITY, MAP_LAYER_Z } from "@/components/features/map/core/layer-order.ts";
import {
    INTERACTIVE_LAYER_PROPS,
    MARKER_ID,
    useMapInteraction,
    useRequestedMarker,
} from "@/components/features/map/core/map-interaction-context.tsx";
import { MapPopup } from "@/components/features/map/core/map-popup.tsx";
import { useLabelState, useStage } from "@/components/features/map/core/pin-stage-context.tsx";
import { MapTooltip } from "@/components/features/map/core/tooltip.tsx";
import { useLandLook } from "@/components/features/map/hooks/use-land-look.ts";
import { regionStyle, type LandLook } from "@/components/features/map/lib/land-styles.ts";
import { areaOutline, type ActiveQuest, type QuestSpot } from "@/components/features/map/lib/quest-spots.ts";
import { sizeOf, toPolygons } from "@/components/features/map/lib/region-shape.ts";
import { createMarkerIconStyle } from "@/components/features/map/lib/styles.tsx";
import { QuestCard } from "@/components/features/map/pins/quest-card.tsx";

export const QUESTS = "quests";
const KINDS = [QUESTS];

const GOLD = "#fbbf24";
// Always a star, also where the game shows a question mark: on the map, that's a landmark
const PIN = createMarkerIconStyle(questPin, { size: [32, 32], anchor: [0.5, 0.75] });

function QuestArea({ spot, radius, look }: { spot: QuestSpot; radius: number; look: LandLook }) {
    const area = React.useMemo(() => {
        const outline = areaOutline(spot, radius);
        return {
            geometry: new MultiPolygon(toPolygons([{ outline, holes: [] }])),
            style: regionStyle(
                { region: { color: GOLD, style: NEW_REGION.style }, size: sizeOf([{ outline, holes: [] }]), waits: false },
                [outline],
                look,
            ),
        };
    }, [spot, radius, look]);
    return <RFeature geometry={area.geometry} style={area.style} />;
}

function QuestMarker({ quest, spot }: { quest: ActiveQuest; spot: QuestSpot }) {
    const { id, x, z } = spot;
    const point = React.useMemo(() => new Point([x, z]), [x, z]);
    const properties = React.useMemo(() => ({ [MARKER_ID]: id }), [id]);
    const { selectedId, hoveredId, deselect } = useMapInteraction();
    const { stage } = useStage();
    const labelState = useLabelState(QUESTS);
    const style = React.useCallback(() => stage.dress(PIN, { id, kinds: KINDS, at: [x, z] }), [stage, id, x, z]);
    useRequestedMarker(id, labelState !== "away");
    // The step is done, or the quests were hidden
    React.useEffect(() => () => deselect(id), [deselect, id]);

    return (
        <>
            <RFeature geometry={point} style={style} properties={properties} />
            <MapTooltip
                id={id}
                priority={LABEL_PRIORITY.quests}
                hovered={hoveredId === id}
                state={labelState}
                position={[x, z]}
                offset={[-16, -8]}
                className="text-amber-300"
            >
                {quest.title}
            </MapTooltip>
            <MapPopup open={selectedId === id} position={[x, z]}>
                <div className="w-72">
                    <QuestCard quest={quest} spot={spot} />
                </div>
            </MapPopup>
        </>
    );
}

interface QuestLayerProps {
    quests: ActiveQuest[];
    /** Whether they're shown. While they leave, `drawn` stays on. */
    visible: boolean;
    drawn: boolean;
    currentLayer: string;
}

/** Where the signed-in player's quests send them. Never in a group, so they can always be found. */
export const QuestLayer = React.memo(function QuestLayer({ quests, visible, drawn, currentLayer }: QuestLayerProps) {
    const { ref, look } = useLandLook(QUESTS, visible);
    const here = quests.flatMap((quest) => quest.spots.filter(({ layer }) => layer === currentLayer).map((spot) => ({ quest, spot })));

    return (
        <>
            <RLayerVector ref={ref} zIndex={MAP_LAYER_Z.outlines}>
                {here.map(({ spot }) => (spot.radius ? <QuestArea key={spot.id} spot={spot} radius={spot.radius} look={look} /> : null))}
            </RLayerVector>
            {drawn && (
                <RLayerVector zIndex={MAP_LAYER_Z.quests} properties={INTERACTIVE_LAYER_PROPS}>
                    {here.map(({ quest, spot }) => (
                        <QuestMarker key={spot.id} quest={quest} spot={spot} />
                    ))}
                </RLayerVector>
            )}
        </>
    );
});
