import React from "react";
import { ArrowSquareOutIcon } from "@phosphor-icons/react";
import { Point } from "ol/geom";
import { Fill, RegularShape, Stroke, Style } from "ol/style";
import { RFeature, RLayerVector } from "rlayers";

import type { OnlineMember } from "@/api/nexuscore/model";
import { DEFAULT_PINS } from "@/components/features/map/config/map-defaults.ts";
import { useBaseMap, type MapExtension } from "@/components/features/map/core/base-map-context.ts";
import { LABEL_PRIORITY, MAP_LAYER_Z } from "@/components/features/map/core/layer-order.ts";
import { useMapInteraction } from "@/components/features/map/core/map-interaction-context.tsx";
import { MapTooltip } from "@/components/features/map/core/tooltip.tsx";
import { EditorButton, EditorPanel } from "@/components/features/map/editor/editor-parts.tsx";
import { EmbeddedMap } from "@/components/features/map/embed/embedded-map.tsx";
import { PlayerLayer } from "@/components/features/map/layers/player-layer.tsx";
import { PlayerPathLayer } from "@/components/features/map/layers/player-path-layer.tsx";
import { playerMarkerId } from "@/components/features/map/lib/player-marker-id.ts";
import { extendPath, type PathStretch } from "@/components/features/map/lib/player-path.ts";
import { dimensionLayer, layerDimension } from "@/lib/dimensions.ts";
import { mapLink } from "@/lib/map-link.ts";

/** Something the player did. */
interface PlayerAction {
    id: string;
    coordinates: number[];
    dimension: string;
    label: string;
    tone: "grey" | "red" | "violet";
}

interface PlayerMapProps {
    /** The player, where they are or were last. */
    player: Pick<OnlineMember, "thorny_id" | "whitelist" | "xuid" | "location" | "dimension">;
    online: boolean;
    /** Newest first. */
    actions: PlayerAction[];
    /** The action that's pointed at in a list next to the map. */
    pointedId: string | null;
}

const PlayerMapContext = React.createContext<PlayerMapProps | null>(null);

function usePlayerMap(): PlayerMapProps {
    const context = React.useContext(PlayerMapContext);
    if (!context) throw new Error("usePlayerMap must be used inside <PlayerMap>");
    return context;
}

const COLOURS: Record<PlayerAction["tone"], string> = { grey: "#e4e4e7", red: "#ef4444", violet: "#8b5cf6" };
const POINTED = "#0ea5e9";
const PLAYERS = DEFAULT_PINS.find(({ id }) => id === "players")!;

/** A small block. */
function blockStyle(color: string, radius: number, zIndex: number): Style {
    return new Style({
        zIndex,
        image: new RegularShape({ points: 4, angle: Math.PI / 4, radius, fill: new Fill({ color }), stroke: new Stroke({ color: "rgba(0, 0, 0, 0.75)", width: 2 }) }),
    });
}

const STYLES = Object.fromEntries(Object.entries(COLOURS).map(([tone, color]) => [tone, blockStyle(color, 7, 0)]));
const POINTED_STYLE = blockStyle(POINTED, 10, 1);

function ActionMarker({ action: { id, coordinates, label, tone } }: { action: PlayerAction }) {
    const { pointedId } = usePlayerMap();
    // The middle of the block
    const [x, z] = [coordinates[0] + 0.5, coordinates[2] + 0.5];
    const point = React.useMemo(() => new Point([x, z]), [x, z]);
    const isPointed = pointedId === id;

    return (
        <>
            <RFeature geometry={point} style={isPointed ? POINTED_STYLE : STYLES[tone]} />
            {isPointed && (
                <MapTooltip id={id} priority={LABEL_PRIORITY.players} hovered position={[x, z]} positioning="bottom-center" offset={[0, -12]}>
                    {label}
                </MapTooltip>
            )}
        </>
    );
}

/** What the player did in the dimension you're looking at. */
function Actions() {
    const { actions } = usePlayerMap();
    const { seenLayerId } = useBaseMap();
    // The newest on top
    const here = actions.filter(({ dimension }) => dimension === layerDimension(seenLayerId)).reverse();
    return (
        <RLayerVector zIndex={MAP_LAYER_Z.quests}>
            {here.map((action) => (
                <ActionMarker key={action.id} action={action} />
            ))}
        </RLayerVector>
    );
}

/** Where they went since the map opened. The API only knows where they are now. */
function Path() {
    const { player, online } = usePlayerMap();
    const { seenLayerId } = useBaseMap();
    const [x, , z] = player.location;
    const { dimension } = player;
    const [path, setPath] = React.useState<PathStretch[]>([]);
    React.useEffect(() => {
        setPath((current) => extendPath(current, online ? { x, z, dimension } : null));
    }, [online, x, z, dimension]);
    return <PlayerPathLayer path={path} dimension={layerDimension(seenLayerId)} layer={seenLayerId} />;
}

/** Offline players aren't on the map by themselves. */
function LastSeen() {
    const { player, online } = usePlayerMap();
    const { seenLayerId, isDrawn, showLayer } = useBaseMap();
    const lastSeen = React.useMemo<OnlineMember[]>(
        () => [{ ...player, whitelist: `${player.whitelist} was last here`, username: "", user_id: 0, session: "", hidden: false }],
        [player],
    );
    // The same spot has other coordinates in another dimension, and they aren't there
    if (online || layerDimension(seenLayerId) !== player.dimension) return null;
    return <PlayerLayer players={lastSeen} toggle={{ ...PLAYERS, visible: isDrawn("players") }} currentlayer={seenLayerId} onTravel={showLayer} />;
}

/** Follows the player for as long as they're online, also when they come back. */
function Follow() {
    const { player, online } = usePlayerMap();
    const { selectedId, requestedId, request } = useMapInteraction();
    const id = playerMarkerId(player);
    const isLost = online && selectedId !== id && requestedId !== id;
    React.useEffect(() => {
        if (isLost) request(id);
    }, [isLost, request, id]);
    return null;
}

/** To look around, on the full map. */
function OpenMapButton() {
    const { location, dimension } = usePlayerMap().player;
    return (
        <EditorPanel>
            <EditorButton asChild size="icon">
                <a href={mapLink(location, dimension)} target="_blank" rel="noreferrer" aria-label="Open on the map" title="Open on the map">
                    <ArrowSquareOutIcon weight="bold" />
                </a>
            </EditorButton>
        </EditorPanel>
    );
}

const EXTENSIONS: MapExtension[] = [
    {
        id: "player",
        corner: <OpenMapButton />,
        children: (
            <>
                <Path />
                <Actions />
                <LastSeen />
                <Follow />
            </>
        ),
    },
];

/** One player on the map: it follows them while they're online, draws where they went and marks what they did. */
export function PlayerMap(props: PlayerMapProps) {
    const { location, dimension } = props.player;
    return (
        <PlayerMapContext value={props}>
            <EmbeddedMap start={{ x: location[0], z: location[2], layer: dimensionLayer(dimension) }} extensions={EXTENSIONS} />
        </PlayerMapContext>
    );
}
