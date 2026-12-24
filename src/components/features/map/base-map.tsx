import { Fragment, useEffect, useMemo, useRef, useState } from "react";
import { useSearch } from "@tanstack/react-router";
import { RMap, useOL } from "rlayers";

import { FollowPill } from "@/components/features/map/controls/follow-pill.tsx";
import { ControlBar } from "@/components/features/map/controls/control-bar";
import { EdgeZoomControl } from "@/components/features/map/controls/edge-zoom-control.tsx";
import { WorldTileLayer } from "@/components/features/map/layers/tile-layer.tsx";
import { AtmosphereLayer } from "@/components/features/map/layers/atmosphere-layer.tsx";
import { useSky } from "@/components/features/map/hooks/use-sky.ts";
import { useWorldBorder } from "@/components/features/map/hooks/use-world-border.ts";
import { useStoredToggles } from "@/components/features/map/hooks/use-stored-toggles.ts";

import { DEFAULT_LAYERS, DEFAULT_PINS } from "@/components/features/map/config/map-defaults.ts";
import { BaseMapProvider, type MapClick, type MapExtension } from "@/components/features/map/core/base-map-context.ts";
import { useMapRegions } from "@/components/features/map/hooks/use-map-regions.ts";
import type { QuestControls } from "@/components/features/map/hooks/use-quest-extension.tsx";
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
const NO_EXTENSIONS: MapExtension[] = [];
const ALL_PINS = DEFAULT_PINS.map((pin) => ({ ...pin, visible: true }));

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

/** Where a map opens. */
export interface MapStart {
    x: number;
    z: number;
    layer: string;
    /** On the scale of the `?zoom=` link. */
    zoom?: number;
}

/** Close enough to recognise builds. */
const START_ZOOM = 1;

interface BaseMapProps {
    /** For a map that's only a part of the page: it opens here instead of where the page's address says. */
    start?: MapStart;
    /** The control bar and the other ways to look around. */
    controls?: boolean;
    /** What this map can do besides showing the world. Keep the list the same while nothing changes. */
    extensions?: MapExtension[];
    /** The time of day, weather and effects of the live world. Without them it's always noon. */
    sky?: boolean;
    /** Keeps the shown pins and the layer in this browser. Otherwise the map always opens with every pin. */
    remembers?: boolean;
    /** The quests listed in the search. */
    quests?: QuestControls;
}

/** The world with its places and players, and the controls to look around. */
export function BaseMap({ start, controls = true, extensions = NO_EXTENSIONS, remembers = false, sky: isLive = false, quests }: BaseMapProps) {
    // Get URL search parameters
    const pageSearch = useSearch({ strict: false });
    const [opened] = useState(start);
    const searchParams = opened ? { zoom: START_ZOOM, ...opened } : pageSearch;

    // Parse coordinates from URL (zoom uses the legacy Leaflet scale, -5 to 6)
    const urlX = searchParams?.x !== undefined ? Number(searchParams.x) : undefined;
    const urlZ = searchParams?.z !== undefined ? Number(searchParams.z) : undefined;
    const urlZoom = searchParams?.zoom !== undefined ? Number(searchParams.zoom) : undefined;

    // Set initial position based on URL params or default (Minecraft [x, z])
    const position: [number, number] = urlX !== undefined && urlZ !== undefined ? [urlX, urlZ] : [0, 0];
    const initialZoom = urlZoom !== undefined ? fromLegacyZoom(urlZoom) : MAP_ZOOM.default;

    const [storedPins, setpintoggles] = useStoredToggles(remembers ? "everthorn-map-pins" : null, remembers ? DEFAULT_PINS : ALL_PINS);
    // A place found with the search shows its kind of pin, without changing the visitor's saved pins until they do
    const [foundKind, setFoundKind] = useState<string | null>(null);
    const pintoggles = useMemo(
        () => (foundKind ? storedPins.map((pin) => (pin.id === foundKind ? { ...pin, visible: true } : pin)) : storedPins),
        [storedPins, foundKind],
    );
    const [storedLayers, setlayertoggles] = useStoredToggles(remembers ? "everthorn-map-layers" : null, DEFAULT_LAYERS);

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

    function reveal_place(place: Place) {
        const { kind, layer } = place;
        for (const extension of extensions) extension.onReveal?.(place);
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
    // The extensions' kinds come and go like the pins, but they're not in the pins panel
    const staged = useMemo(
        () => [
            ...stagedPins,
            ...extensions.flatMap(({ kinds = [] }) => kinds.map((kind) => ({ ...kind, visible: kind.visible && !isSwitching }))),
        ],
        [stagedPins, extensions, isSwitching],
    );
    const pinStage = usePinStage(staged, pointedAt, seenLayerId);
    const drawnPins = Object.fromEntries(pinStage.drawn.map((pin) => [pin.id, pin]));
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
        () => [
            ...extensions.flatMap((extension) => extension.places ?? []),
            ...listPlaces(projectsQuery.data ?? NO_PROJECTS, pinsQuery.data ?? NO_PINS),
        ],
        [extensions, projectsQuery.data, pinsQuery.data],
    );
    const hidden = useMemo(() => new Set(extensions.flatMap(({ hides = [] }) => hides)), [extensions]);
    const drawnProjects = useMemo(
        () => (projectsQuery.data ?? NO_PROJECTS).filter(({ project_id }) => !hidden.has(`project:${project_id}`)),
        [projectsQuery.data, hidden],
    );
    const drawnMapPins = useMemo(() => (pinsQuery.data ?? NO_PINS).filter(({ id }) => !hidden.has(`pin:${id}`)), [pinsQuery.data, hidden]);
    const mapRegions = useMapRegions();
    const showsAll = extensions.some((extension) => extension.showsEveryRegion);
    const regions = useMemo(() => shapeRegions(mapRegions, places, showsAll), [mapRegions, places, showsAll]);
    const border = useWorldBorder(seenLayerId);
    const isTestingSky = extensions.some((extension) => extension.testsSky);
    const sky = useSky(places, isTestingSky ? "test" : isLive ? "live" : "plain");
    const groupingRegions = showsRegions ? regions : null;
    const [regionNames] = useState<RegionNames>(() => ({ gathered: new Set(), crowded: new Set() }));

    const handleClick = (click: MapClick) => extensions.some((extension) => extension.onClick?.(click));
    const cursorFor = (markerId: string | null) =>
        extensions.map((extension) => extension.cursor?.(markerId)).find((cursor) => cursor !== undefined);

    const baseMap = {
        layer: activeLayer,
        seenLayerId,
        projects: projectsQuery.data ?? NO_PROJECTS,
        pins: pinsQuery.data ?? NO_PINS,
        regions,
        sky,
        isDrawn: (kind: string) => !!drawnPins[kind]?.visible,
        showLayer: travel,
        reveal: reveal_place,
    };

    return (
        <RMap
            initial={{ center: position, zoom: initialZoom }}
            projection={minecraftViewProjection}
            noDefaultControls={true}
            className={"relative z-0 flex w-full h-full bg-gray-950 select-none [-webkit-touch-callout:none]"}
        >
            <MapViewSetup center={position} zoom={initialZoom} border={border} />

            <PinStageProvider value={pinStage}>
                <MapInteractionProvider onClick={handleClick} cursor={cursorFor}>
                    <BaseMapProvider value={baseMap}>
                        <WorldTileLayer
                            layer={activeLayerId}
                            onPrepare={setSeenLayerId}
                            onAppear={() => pinStage.stage.release()}
                            daylight={sky.daylight}
                        />

                        {(isLive || isTestingSky) && <AtmosphereLayer layer={seenLayerId} border={border} sky={sky} />}

                        <MapNavigator x={urlX} z={urlZ} zoom={urlZoom} />

                        {controls && (
                            <>
                                <ControlBar
                                    pins={pintoggles}
                                    layers={layertoggles}
                                    update_layers={update_layers}
                                    daylight={sky.daylight}
                                    sky={isLive ? sky : undefined}
                                    toggle_pin={toggle_pin}
                                    point_at_pin={setPointedAt}
                                    online_players={players?.length}
                                    players={players ?? NO_PLAYERS}
                                    failed_pins={failed_pins}
                                    places={searchable}
                                    reveal_place={reveal_place}
                                    quests={quests}
                                />
                                <EdgeZoomControl />
                                <FollowPill players={players ?? NO_PLAYERS} />
                                <ContextMenu layer={activeLayer} canTeleport={isCM} />
                            </>
                        )}
                        {/* In the middle of the map, or under the control bar where it's too narrow for both. Its open panels cover this */}
                        <div className="@container pointer-events-none absolute inset-x-0 top-0 z-10">
                            <div className="m-2.5 flex flex-col items-start gap-2 pt-[54px] pr-[54px] *:pointer-events-auto @4xl:items-center @4xl:px-0 @4xl:pt-0">
                                {extensions.map(({ id, dock }) => dock && <Fragment key={id}>{dock}</Fragment>)}
                            </div>
                            <div className="absolute top-0 right-0 m-2.5 flex flex-col items-end gap-2 *:pointer-events-auto">
                                {extensions.map(({ id, corner }) => corner && <Fragment key={id}>{corner}</Fragment>)}
                            </div>
                        </div>
                        <LabelRoom regions={groupingRegions} regionNames={regionNames} />

                        <PlayerLayer players={players ?? NO_PLAYERS} toggle={drawnPins.players} currentlayer={seenLayerId} onTravel={travel} />

                        <RegionLayer visible={isShown("regions") && placesKnown} regions={regions} regionNames={regionNames} />

                        {extensions.map(({ id, children }) => children && <Fragment key={id}>{children}</Fragment>)}

                        <RegionalLayerManager
                            projects={drawnProjects}
                            pins={drawnMapPins}
                            currentLayerId={seenLayerId}
                            regions={groupingRegions}
                            regionNames={regionNames}
                            grouped={!extensions.some((extension) => extension.ungrouped)}
                            toggles={{
                                projects: drawnPins.projects,
                                landmarks: drawnPins.relics,
                                farms: drawnPins.farms,
                                shops: drawnPins.shops,
                            }}
                        />
                    </BaseMapProvider>
                </MapInteractionProvider>
            </PinStageProvider>
        </RMap>
    );
}
