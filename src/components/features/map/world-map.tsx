import { useEffect, useMemo, useRef, useState } from "react";
import { useSearch } from "@tanstack/react-router";
import { RMap, useOL } from "rlayers";

import { FollowPill } from "@/components/features/map/controls/follow-pill.tsx";
import { ControlBar } from "@/components/features/map/controls/control-bar";
import { EdgeZoomControl } from "@/components/features/map/controls/edge-zoom-control.tsx";
import { WorldTileLayer } from "@/components/features/map/layers/tile-layer.tsx";
import { AtmosphereLayer } from "@/components/features/map/layers/atmosphere-layer.tsx";
import { useDaylight } from "@/components/features/map/hooks/use-daylight.ts";
import { useWeather } from "@/components/features/map/hooks/use-weather.ts";
import { useWorldBorder } from "@/components/features/map/hooks/use-world-border.ts";
import { useStoredToggles } from "@/components/features/map/hooks/use-stored-toggles.ts";

import { DEFAULT_LAYERS, DEFAULT_PINS } from "@/components/features/map/config/map-defaults.ts";
import { QUESTS, QuestLayer } from "@/components/features/map/layers/quest-layer.tsx";
import { useActiveQuests } from "@/components/features/map/hooks/use-active-quests.ts";
import { questPlaces } from "@/components/features/map/lib/quest-spots.ts";
import { PlayerLayer } from "@/components/features/map/layers/player-layer.tsx";
import { listPlaces, type Place } from "@/components/features/map/lib/map-search.ts";
import type { RegionNames } from "@/components/features/map/lib/region-names.ts";
import { shapeRegions } from "@/components/features/map/lib/regions.ts";
import { SHOWS_PREVIEW } from "@/components/features/map/config/preview-places.ts";
import { ContextMenu } from "@/components/features/map/controls/context-menu.tsx";
import { RegionalLayerManager } from "@/components/features/map/layers/regional-layer-manager.tsx";
import { RegionLayer } from "@/components/features/map/layers/region-layer.tsx";
import { MapInteractionProvider } from "@/components/features/map/core/map-interaction-context.tsx";
import { PinStageProvider, usePinStage } from "@/components/features/map/core/pin-stage-context.tsx";
import { LabelRoom } from "@/components/features/map/core/label-room.tsx";
import { MapViewSetup } from "@/components/features/map/core/map-view.tsx";
import { MAP_ZOOM, fromLegacyZoom, minecraftViewProjection } from "@/components/features/map/lib/projections.ts";

import { useEverthornMember } from "@/hooks/use-everthorn-member.ts";
import type { OnlineMember, PinOut, ProjectOut } from "@/api/nexuscore/model";
import { useGetOnlineMembersV1GuildsMeOnlineGet } from "@/api/nexuscore/guilds/guilds.ts";
import { useListProjectsV1GuildsMeProjectsGet } from "@/api/nexuscore/projects/projects.ts";
import { useListPinsV1PinsGet } from "@/api/nexuscore/pins/pins.ts";

// Stable empties, so layers don't rebuild on every render while data loads
const NO_PLAYERS: OnlineMember[] = [];
const NO_PROJECTS: ProjectOut[] = [];
const NO_PINS: PinOut[] = [];

const FAILED_RETRY_MS = 30_000;

function retryWhenFailed(query: { state: { status: string } }) {
    return query.state.status === "error" ? FAILED_RETRY_MS : false;
}

/** Failed, including while it retries a first load (React Query calls that pending again). */
function hasFailed(query: { isError: boolean; data: unknown; errorUpdateCount: number }) {
    return query.isError || (query.data === undefined && query.errorUpdateCount > 0);
}

// Component to handle map navigation from URL params
function MapNavigator({ x, z, zoom }: { x?: number; z?: number; zoom?: number }) {
    const { map } = useOL();
    const hasNavigated = useRef(false);

    useEffect(() => {
        if (!hasNavigated.current && x !== undefined && z !== undefined) {
            // Leaflet flyTo([lat, lng], zoom ?? 1, { duration: 1.5 })
            map.getView().animate({
                center: [x, z],
                zoom: fromLegacyZoom(zoom ?? 1),
                duration: 1500,
            });

            hasNavigated.current = true;
        }
    }, [map, x, z, zoom]);

    return null;
}

export default function WorldMap() {
    // Get URL search parameters
    const searchParams = useSearch({ strict: false });

    // Parse coordinates from URL (zoom uses the legacy Leaflet scale, -5 to 6)
    const urlX = searchParams?.x !== undefined ? Number(searchParams.x) : undefined;
    const urlZ = searchParams?.z !== undefined ? Number(searchParams.z) : undefined;
    const urlZoom = searchParams?.zoom !== undefined ? Number(searchParams.zoom) : undefined;

    // Set initial position based on URL params or default (Minecraft [x, z])
    const position: [number, number] = urlX !== undefined && urlZ !== undefined ? [urlX, urlZ] : [0, 0];
    const initialZoom = urlZoom !== undefined ? fromLegacyZoom(urlZoom) : MAP_ZOOM.default;

    const [storedPins, setpintoggles] = useStoredToggles("everthorn-map-pins", DEFAULT_PINS);
    // A place found with the search shows its kind of pin, without changing the visitor's saved pins until they do
    const [foundKind, setFoundKind] = useState<string | null>(null);
    const pintoggles = useMemo(
        () => (foundKind ? storedPins.map((pin) => (pin.id === foundKind ? { ...pin, visible: true } : pin)) : storedPins),
        [storedPins, foundKind],
    );
    const [storedLayers, setlayertoggles] = useStoredToggles("everthorn-map-layers", DEFAULT_LAYERS);

    // A link opens on its own layer, without changing the visitor's saved one until they pick a layer
    const [linkedLayer, setLinkedLayer] = useState(() => DEFAULT_LAYERS.find(({ id }) => id === searchParams?.layer)?.id);
    const layertoggles = linkedLayer
        ? storedLayers.map((layer) => ({ ...layer, visible: layer.id === linkedLayer }))
        : storedLayers;

    function toggle_pin(id: string) {
        setpintoggles(pintoggles.map((pin) => (pin.id === id ? { ...pin, visible: !pin.visible } : pin)));
        setFoundKind(null);
    }

    function update_layers(id: string) {
        const new_layers = layertoggles.map((layer) => ({ ...layer, visible: layer.id === id }));
        setlayertoggles(new_layers);
        setLinkedLayer(undefined);
    }

    /** Goes along with a followed player. Like a link, this doesn't change the visitor's saved layer. */
    function travel(id: string) {
        setLinkedLayer(id);
        // The camera jumps too, so the old layer's pins can't stay to leave slowly
        setSeenLayerId(id);
    }

    function reveal_place({ kind, layer }: Place) {
        if (kind === QUESTS) setQuestsHidden(false);
        setFoundKind(storedPins.some((pin) => pin.id === kind && !pin.visible) ? kind : null);
        if (layer !== activeLayerId) travel(layer);
    }

    // A failed request never takes the map down: it keeps the last data, retries, and says so in the Pins menu
    const playersQuery = useGetOnlineMembersV1GuildsMeOnlineGet({ query: { refetchInterval: 1000 } });
    const projectsQuery = useListProjectsV1GuildsMeProjectsGet({ query: { refetchInterval: retryWhenFailed } });
    const pinsQuery = useListPinsV1PinsGet({ query: { refetchInterval: retryWhenFailed } });

    const failed_pins = [
        ...(hasFailed(playersQuery) ? ["players"] : []),
        ...(hasFailed(projectsQuery) ? ["projects"] : []),
        ...(hasFailed(pinsQuery) ? ["relics", "farms", "shops"] : []),
    ];

    // Hidden players are only shown (faded) to CMs, and the control bar mustn't give them away either
    const { isCM } = useEverthornMember();
    const players = useMemo(
        () => playersQuery.data?.filter((player) => isCM || !player.hidden),
        [playersQuery.data, isCM],
    );

    const quests = useActiveQuests();
    const [questsHidden, setQuestsHidden] = useState(false);
    const showsQuests = quests.length > 0 && !questsHidden;

    const [pointedAt, setPointedAt] = useState<string | null>(null);
    const activeLayer = layertoggles.find((layer) => layer.visible) ?? DEFAULT_LAYERS[0];
    const activeLayerId = activeLayer.id;

    // The pins follow the layer that can be seen. While the next one loads, the old layer's pins leave
    const [seenLayerId, setSeenLayerId] = useState(activeLayerId);
    const isSwitching = seenLayerId !== activeLayerId;
    const stagedPins = useMemo(
        () => (isSwitching ? pintoggles.map((pin) => (pin.id === "players" ? pin : { ...pin, visible: false })) : pintoggles),
        [isSwitching, pintoggles],
    );
    // Quests come and go like the pins, but only for those who have one, so they're not in the pins panel
    const staged = useMemo(
        () => [...stagedPins, { id: QUESTS, name: "Quests", image: "", visible: showsQuests && !isSwitching }],
        [stagedPins, showsQuests, isSwitching],
    );
    const pinStage = usePinStage(staged, pointedAt, seenLayerId);
    const drawnPins = pinStage.drawn;
    // The land is only mapped in the overworld
    const isShown = (id: string) => seenLayerId === "overworld" && stagedPins.some((pin) => pin.id === id && pin.visible);

    // Not from the staged pins: while the layer switches, the leaving pins would regroup
    const showsRegions = SHOWS_PREVIEW && seenLayerId === "overworld" && pintoggles.some((pin) => pin.id === "regions" && pin.visible);
    // Region names keep away from the pins, so they wait until it's known where those are
    const placesKnown = [projectsQuery, pinsQuery].every((query) => query.data !== undefined || hasFailed(query));
    const places = useMemo(
        () =>
            [...(projectsQuery.data ?? []), ...(pinsQuery.data ?? [])].flatMap(({ dimension, coordinates: [x, , z] }) =>
                dimension === "minecraft:overworld" ? [[x, z]] : [],
            ),
        [projectsQuery.data, pinsQuery.data],
    );
    const searchable = useMemo(
        () => [...quests.flatMap(questPlaces), ...listPlaces(projectsQuery.data ?? NO_PROJECTS, pinsQuery.data ?? NO_PINS)],
        [quests, projectsQuery.data, pinsQuery.data],
    );
    const regions = useMemo(() => shapeRegions(places), [places]);
    const { time, setTime, daylight } = useDaylight(places);
    const border = useWorldBorder(seenLayerId);
    const { weather, setWeather, showsSky, toggleSky } = useWeather();
    const groupingRegions = showsRegions ? regions : null;
    const [regionNames] = useState<RegionNames>(() => ({ gathered: new Set(), crowded: new Set() }));

    return (
        <RMap
            initial={{ center: position, zoom: initialZoom }}
            projection={minecraftViewProjection}
            noDefaultControls={true}
            className={"relative z-0 flex w-full h-full bg-gray-950 select-none [-webkit-touch-callout:none]"}
        >
            <MapViewSetup center={position} zoom={initialZoom} border={border} />

            <PinStageProvider value={pinStage}>
                <MapInteractionProvider>
                    <WorldTileLayer
                        layer={activeLayerId}
                        onPrepare={setSeenLayerId}
                        onAppear={() => pinStage.stage.release()}
                        daylight={daylight}
                    />

                    <AtmosphereLayer layer={seenLayerId} border={border} weather={weather} showsSky={showsSky} daylight={daylight} />

                    <MapNavigator x={urlX} z={urlZ} zoom={urlZoom} />

                    <ControlBar
                        pins={pintoggles}
                        layers={layertoggles}
                        update_layers={update_layers}
                        sky={{
                            time,
                            set_time: setTime,
                            weather,
                            set_weather: setWeather,
                            shows_sky: showsSky,
                            toggle_sky: toggleSky,
                        }}
                        toggle_pin={toggle_pin}
                        point_at_pin={setPointedAt}
                        online_players={players?.length}
                        players={players ?? NO_PLAYERS}
                        failed_pins={failed_pins}
                        places={searchable}
                        reveal_place={reveal_place}
                        quests={quests}
                        shows_quests={showsQuests}
                        toggle_quests={() => setQuestsHidden(showsQuests)}
                    />
                    <EdgeZoomControl />
                    <FollowPill players={players ?? NO_PLAYERS} />
                    <LabelRoom regions={groupingRegions} regionNames={regionNames} />
                    <ContextMenu layer={activeLayer} canTeleport={isCM} />

                    <PlayerLayer players={players ?? NO_PLAYERS} toggle={drawnPins[1]} currentlayer={seenLayerId} onTravel={travel} />

                    <RegionLayer visible={isShown("regions") && placesKnown} regions={regions} regionNames={regionNames} />

                    <QuestLayer
                        quests={quests}
                        visible={showsQuests && !isSwitching}
                        drawn={drawnPins.some(({ id, visible }) => id === QUESTS && visible)}
                        currentLayer={seenLayerId}
                    />

                    <RegionalLayerManager
                        projects={projectsQuery.data ?? NO_PROJECTS}
                        pins={pinsQuery.data ?? NO_PINS}
                        currentLayerId={seenLayerId}
                        regions={groupingRegions}
                        regionNames={regionNames}
                        toggles={{
                            projects: drawnPins[0],
                            landmarks: drawnPins[2],
                            farms: drawnPins[3],
                            shops: drawnPins[4],
                        }}
                    />
                </MapInteractionProvider>
            </PinStageProvider>
        </RMap>
    );
}
