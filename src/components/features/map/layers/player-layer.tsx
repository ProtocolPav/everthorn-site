import React from "react";
import { RFeature, RLayerVector } from "rlayers";
import type { Style } from "ol/style";
import { CircleDashedIcon } from "@phosphor-icons/react";

import playerPin from "/map/pins/steve.png";
import netherPlayerPin from "/map/pins/steve_nether.png";
import endPlayerPin from "/map/pins/steve_end.png";
import type { Toggle } from "@/components/features/map/types";
import type { OnlineMember } from "@/api/nexuscore/model";
import { useEverthornMember } from "@/hooks/use-everthorn-member.ts";
import { createPlayerIconStyle, loadPlayerIcon } from "@/components/features/map/lib/styles.tsx";
import { MapTooltip } from "@/components/features/map/core/tooltip.tsx";
import {
    INTERACTIVE_LAYER_PROPS,
    MARKER_ID,
    useMapInteraction,
    useRequestedMarker,
} from "@/components/features/map/core/map-interaction-context.tsx";
import { useGlidingPoint } from "@/components/features/map/hooks/use-gliding-point.ts";
import { useFollowPlayer } from "@/components/features/map/hooks/use-follow-player.ts";
import { playerMarkerId } from "@/components/features/map/lib/player-marker-id.ts";
import { useLabelState, useStage } from "@/components/features/map/core/pin-stage-context.tsx";
import { findPlayerHead } from "@/components/features/map/lib/player-heads.ts";
import { LABEL_PRIORITY, MAP_LAYER_Z } from "@/components/features/map/core/layer-order.ts";

/** Blocks someone can fly between two positions; one may be missed. */
const FURTHEST_MOVE = 150;

/** Players keep moving during a zoom or drag. OpenLayers takes these, but rlayers' types leave them out. */
const KEEPS_MOVING = { updateWhileAnimating: true, updateWhileInteracting: true };

interface PlayerIconSources {
    overworld: string;
    nether: string;
    end: string;
}

const fallbackIcons: PlayerIconSources = {
    overworld: playerPin,
    nether: netherPlayerPin,
    end: endPlayerPin,
};

async function resolvePlayerIcons(xuid: string): Promise<PlayerIconSources> {
    const head = await findPlayerHead(xuid);
    if (!head) return fallbackIcons;
    return { overworld: head, nether: head, end: head };
}

/** Which icon to show, and whether it gets the underground (grayscale) treatment. */
function getPlayerIcon(player: OnlineMember, icons: PlayerIconSources): { src: string; underground: boolean } {
    switch (player.dimension) {
        case "minecraft:overworld":
            return { src: icons.overworld, underground: player.location[1] < 40 };
        case "minecraft:nether":
            return { src: icons.nether, underground: false };
        case "minecraft:the_end":
            return { src: icons.end, underground: false };
        default:
            return { src: icons.overworld, underground: false };
    }
}

function get_coordinates(player: OnlineMember, layer: string): [number, number] {
    const [x, , z] = player.location;
    if (layer !== "nether" && player.dimension === "minecraft:nether") return [x * 8, z * 8];
    if (layer === "nether" && player.dimension !== "minecraft:nether") return [x / 8, z / 8];
    return [x, z];
}

function usePlayerStyle(src: string, underground: boolean, opacity: number, fallback: string): Style {
    const [img, setImg] = React.useState<HTMLCanvasElement | null>(null);

    React.useEffect(() => {
        // Keep showing the previous icon until the new one is ready
        let cancelled = false;
        loadPlayerIcon(src, underground)
            .then((canvas) => {
                if (!cancelled) setImg(canvas);
            })
            .catch(() => undefined);
        return () => {
            cancelled = true;
        };
    }, [src, underground]);

    return React.useMemo(() => createPlayerIconStyle(img ?? fallback, opacity), [img, fallback, opacity]);
}

const dimensionLabel: Record<string, string> = {
    "minecraft:overworld": "O",
    "minecraft:nether": "N",
    "minecraft:the_end": "E",
};

interface PlayerMarkerProps {
    player: OnlineMember;
    isCM: boolean;
    currentlayer: string;
    onTravel: (layer: string) => void;
}

function PlayerMarker({ player, isCM, currentlayer, onTravel }: PlayerMarkerProps) {
    const [icons, setIcons] = React.useState(fallbackIcons);
    const { hoveredId, selectedId, deselect } = useMapInteraction();

    React.useEffect(() => {
        if (!player.xuid) return;
        let cancelled = false;
        void resolvePlayerIcons(player.xuid).then((resolved) => {
            if (!cancelled) setIcons(resolved);
        });
        return () => {
            cancelled = true;
        };
    }, [player.xuid]);

    const id = playerMarkerId(player);
    const following = selectedId === id;
    const stop = React.useCallback(() => deselect(id), [deselect, id]);
    // They went offline, or the players were hidden
    React.useEffect(() => stop, [stop]);

    const [x, z] = get_coordinates(player, currentlayer);
    // A block in the Nether is eight on the other layers
    const furthest = player.dimension === "minecraft:nether" && currentlayer !== "nether" ? FURTHEST_MOVE * 8 : FURTHEST_MOVE;
    const point = useGlidingPoint({ x, z, layer: currentlayer, furthest, everyFrame: following });
    useFollowPlayer({ following, point, dimension: player.dimension, layer: currentlayer, onTravel, onStop: stop });
    const properties = React.useMemo(() => ({ [MARKER_ID]: id }), [id]);

    const { src, underground } = getPlayerIcon(player, icons);
    const style = usePlayerStyle(
        src,
        underground,
        player.hidden ? 0.6 : 1,
        getPlayerIcon(player, fallbackIcons).src,
    );

    const { stage } = useStage();
    const labelState = useLabelState("players");
    useRequestedMarker(id, labelState !== "away");
    const stagedStyle = React.useCallback(
        () => stage.dress(style, { id, kinds: ["players"], at: point.getCoordinates() }),
        [stage, style, id, point],
    );

    return (
        <>
            <RFeature geometry={point} style={stagedStyle} properties={properties} />

            <MapTooltip
                id={id}
                priority={LABEL_PRIORITY.players}
                permanent
                state={labelState}
                hovered={hoveredId === id}
                follow={point}
                positioning="top-center"
                // Leaflet: direction "bottom", offset [0, 10], plus the 6px tooltip margin
                offset={[0, 16]}
                className="flex flex-row gap-1 items-center"
            >
                {player.hidden && isCM ? <CircleDashedIcon weight="bold" className="size-3" /> : null}
                {player.dimension.split(":")[1] !== currentlayer && (
                    <span>({dimensionLabel[player.dimension ?? ""] ?? "?"})</span>
                )}
                {player.whitelist}
            </MapTooltip>
        </>
    );
}

export function PlayerLayer({
    players,
    toggle,
    currentlayer,
    onTravel,
}: {
    players: OnlineMember[];
    toggle: Toggle;
    currentlayer: string;
    /** The map follows a player to another dimension, shown by this layer. */
    onTravel: (layer: string) => void;
}) {
    const { isCM } = useEverthornMember();

    if (!toggle.visible) return null;

    return (
        <RLayerVector zIndex={MAP_LAYER_Z.players} {...KEEPS_MOVING} properties={INTERACTIVE_LAYER_PROPS}>
            {players.map((player) => (
                <PlayerMarker
                    key={player.thorny_id}
                    player={player}
                    isCM={isCM}
                    currentlayer={currentlayer}
                    onTravel={onTravel}
                />
            ))}
        </RLayerVector>
    );
}
