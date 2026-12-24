import { Vector as LayerVector } from "ol/layer";
import { Vector as SourceVector, Cluster } from "ol/source";
import type { Options as ClusterOptions } from "ol/source/Cluster";
import type BaseObject from "ol/Object";
import Feature from "ol/Feature";
import type Geometry from "ol/geom/Geometry";
import Point from "ol/geom/Point";
import type { Coordinate } from "ol/coordinate";
import type { Extent } from "ol/extent";
import type { Projection } from "ol/proj";
import type { StyleLike } from "ol/style/Style";
import { RLayerCluster } from "rlayers";
import type { RLayerClusterProps } from "rlayers";

import { motionLook, planTransition, travelled, type Cluster as PinCluster, type ClusterMotion } from "@/components/features/map/lib/cluster-motion.ts";
import { BEHIND_BLOCK, BLOCK_SIZE, sameSpotReach } from "@/components/features/map/lib/cluster-radius.ts";
import { LEGACY_ZOOM_OFFSET, zoomForResolution } from "@/components/features/map/lib/projections.ts";
import { clearNames, type NameBox } from "@/components/features/map/lib/name-clearance.ts";
import { crowdedNames, measureName } from "@/components/features/map/lib/region-names.ts";
import { GATHERED_UP_TO, pinRegionAt, type RegionShape } from "@/components/features/map/lib/regions.ts";

function resolutionForZoom(zoom: number): number {
    return 2 ** (LEGACY_ZOOM_OFFSET - zoom);
}

/** Property of a cluster and its point: it's only drawn while groups split or merge, and gone after. */
export const CLUSTER_GHOST = "clusterGhost";
/** Feature property: how a cluster looks while groups split or merge. */
export const CLUSTER_LOOK = "clusterLook";
/** Feature property: the region (`RegionShape`) whose pins are all gathered in this cluster. */
export const CLUSTER_REGION = "clusterRegion";

/** How much closer the map gets on the way to the next zoom level, in small steps. */
const WITHIN_LEVEL = Array.from({ length: 11 }, (_, i) => 2 ** (i / 10));

const ANIMATION_MS = 320;

function prefersReducedMotion(): boolean {
    return typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
}

function pointOf(feature: Feature<Geometry>): Point {
    return feature.getGeometry() as Point;
}

function membersOf(feature: Feature<Geometry>): Feature<Geometry>[] {
    return (feature.get("features") as Feature<Geometry>[] | undefined) ?? [];
}

/** The larger of the distances along x and z, because groups form within a square. */
function apart(a: Coordinate, b: Coordinate): number {
    return Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]));
}

function middleOf(pins: Feature<Geometry>[]): Coordinate {
    const sum = pins.map((pin) => pointOf(pin).getCoordinates()).reduce(([x, z], at) => [x + at[0], z + at[1]], [0, 0]);
    return [sum[0] / pins.length, sum[1] / pins.length];
}

interface Flight {
    feature: Feature<Geometry>;
    motion: ClusterMotion;
    from: Coordinate;
    to: Coordinate;
}

interface ClusterAnimation {
    frame: number;
    flights: Flight[];
    ghosts: Feature<Geometry>[];
}

/** A cluster as it was drawn before a change. */
interface DrawnCluster extends PinCluster<Feature<Geometry>> {
    region?: RegionShape;
}

interface ZoomClusterOptions extends ClusterOptions<Feature<Geometry>> {
    /** Cluster radius in px for a whole zoom level (Leaflet.markercluster `maxClusterRadius`). */
    distanceForZoom: (zoom: number) => number;
    /** The fewest pins that make a group at a whole zoom level. Without it, groups are left as they are. */
    fewestForZoom?: (zoom: number) => number;
}

/**
 * `ol/source/Cluster` that clusters once per whole zoom level instead of on every resolution change.
 * With smooth (fractional) zoom the stock source would re-cluster every animation frame and
 * make markers flicker; Leaflet.markercluster also clusters per zoom level.
 */
export class ZoomCluster extends Cluster<Feature<Geometry>> {
    private readonly distanceForZoom: (zoom: number) => number;
    private readonly fewestForZoom?: (zoom: number) => number;
    private zoom: number | undefined;
    private animation: ClusterAnimation | null = null;
    /** The map is about to draw, so a refresh can't wait. */
    private drawing = false;
    private refreshQueued = false;
    private regions: RegionShape[] | null = null;
    /** Ids of the regions whose name has no room next to the others and the groups. */
    crowded = new Set<string>();
    /** Which region decides about each spot with a pin. A pin that's moved gets a new point. */
    private regionOfSpot = new WeakMap<Point, RegionShape | null>();

    constructor({ distanceForZoom, fewestForZoom, ...options }: ZoomClusterOptions) {
        super(options);
        this.distanceForZoom = distanceForZoom;
        this.fewestForZoom = fewestForZoom;
    }

    override loadFeatures(extent: Extent, resolution: number, projection: Projection): void {
        const zoom = zoomForResolution(resolution);
        if (zoom !== this.zoom) {
            this.zoom = zoom;
            this.distance = this.distanceForZoom(zoom);
            // Regions inside others only count once they show
            this.regionOfSpot = new WeakMap();
        }
        this.drawing = true;
        super.loadFeatures(extent, resolutionForZoom(zoom), projection);
        this.drawing = false;
    }

    /**
     * Re-clusters, and animates how the old groups turn into the new ones (see `planTransition`): when the
     * zoom changes, and when pins come or go, like when a kind is shown or hidden.
     */
    override refresh(): void {
        if (this.drawing) {
            this.recluster();
            return;
        }
        // Pins come and go one at a time, and each one asks for a refresh. One for all of them is enough
        if (this.refreshQueued) return;
        this.refreshQueued = true;
        queueMicrotask(() => {
            this.refreshQueued = false;
            this.recluster();
        });
    }

    /**
     * Keeps groups inside these regions, and zoomed out gathers all of a region's pins where its name is. A region
     * can also leave its pins to the one around it, or never group them.
     * `null` groups pins without looking at regions.
     */
    setRegions(regions: RegionShape[] | null): void {
        if (regions === this.regions) return;
        this.regions = regions;
        this.regionOfSpot = new WeakMap();
        this.refresh();
    }

    private regionOf(pin: Feature<Geometry>): RegionShape | null {
        const spot = pointOf(pin);
        let region = this.regionOfSpot.get(spot);
        if (region === undefined) {
            region = pinRegionAt(spot.getCoordinates(), this.regions ?? [], this.resolution) ?? null;
            this.regionOfSpot.set(spot, region);
        }
        return region;
    }

    /** Like the stock one, but pins only join others of their own region. */
    protected override cluster(): void {
        this.crowded = new Set();
        if (!this.regions) {
            super.cluster();
            this.tidyGroups();
            return;
        }
        if (this.resolution === undefined || !this.source) return;
        const source = this.source;
        const reach = this.distance * this.resolution;
        const gathers = this.zoom !== undefined && this.zoom <= GATHERED_UP_TO;
        const grouped = new Set<Feature<Geometry>>();

        for (const pin of source.getFeatures()) {
            if (grouped.has(pin)) continue;
            const region = this.regionOf(pin);
            const [x, z] = pointOf(pin).getCoordinates();
            if (region?.region.pins === "loose") {
                this.features.push(this.createCluster([pin], [x, z, x, z]));
                continue;
            }
            // Without a name there's nothing to gather them in
            const isGathered = gathers && region !== null && region.region.name_size > 0;
            const extent: Extent = [x - reach, z - reach, x + reach, z + reach];
            const members = (isGathered ? source.getFeatures() : source.getFeaturesInExtent(extent)).filter(
                (other) => !grouped.has(other) && this.regionOf(other) === region,
            );
            for (const member of members) grouped.add(member);
            const cluster = this.createCluster(members, extent);
            if (isGathered && members.length > 1) {
                cluster.set(CLUSTER_REGION, region, true);
                pointOf(cluster).setCoordinates([region.name.x, region.name.z]);
            }
            this.features.push(cluster);
        }
        this.tidyGroups(this.findNames());

        // From afar there may be groups that found no other place
        if (gathers) {
            const blocks = this.features
                .filter((cluster) => membersOf(cluster).length > 1 && !cluster.get(CLUSTER_REGION))
                .map((cluster) => pointOf(cluster).getCoordinates());
            this.findNames(blocks);
        }
    }

    /**
     * The names that show from this zoom level up to the next one, and where. Groups stay put in between, so they
     * also make room for a name that's still to appear. Leaves out names that would run into another one or a block.
     */
    private findNames(blocks: number[][] = []): NameBox[] {
        const { regions, resolution } = this;
        if (!regions || resolution === undefined) return [];
        const gathered = new Set(this.features.map((cluster) => cluster.get(CLUSTER_REGION) as RegionShape | undefined));
        // In px at the start of this zoom level. From there on a name only gets smaller compared to the land
        const sizes = new Map(
            regions.flatMap((shape) => {
                for (const closer of WITHIN_LEVEL) {
                    const layout = measureName(shape, closer / resolution, gathered.has(shape));
                    if (layout) return [[shape, { width: layout.width / closer, height: layout.size / closer }] as const];
                }
                return [];
            }),
        );
        const drawn = regions.filter((shape) => sizes.has(shape));
        const sizeOf = (shape: RegionShape) => sizes.get(shape) ?? { width: 0, height: 0 };
        this.crowded = crowdedNames(drawn, blocks, resolution, sizeOf);
        return drawn
            .filter(({ region }) => !this.crowded.has(region.id))
            .map((shape) => {
                const { width, height } = sizeOf(shape);
                return { x: shape.name.x, z: shape.name.z, halfWidth: (width * resolution) / 2, halfHeight: (height * resolution) / 2 };
            });
    }

    /**
     * Makes the groups easier on the eye. Too few pins for a group fall apart, except on the same spot. Groups
     * that would overlap become one, and take in the pins that would be hidden behind them. Then they make room for the names of regions.
     */
    private tidyGroups(names: NameBox[] = []): void {
        if (!this.fewestForZoom || this.zoom === undefined || this.resolution === undefined) return;
        const fewest = this.fewestForZoom(this.zoom);
        const { resolution } = this;
        const crowds: { members: Feature<Geometry>[]; at: Coordinate; region: RegionShape | null }[] = [];
        const loose: Feature<Geometry>[] = [];
        const rest: Feature<Geometry>[] = [];

        for (const cluster of this.features) {
            const members = membersOf(cluster);
            const isLoose = this.regions && this.regionOf(members[0])?.region.pins === "loose";
            if (cluster.get(CLUSTER_REGION) || isLoose) rest.push(cluster);
            else if (members.length < fewest) loose.push(...members);
            else crowds.push({ members, at: pointOf(cluster).getCoordinates(), region: this.regions && this.regionOf(members[0]) });
        }

        for (let i = 0; i < crowds.length; i++) {
            for (let k = i + 1; k < crowds.length; k++) {
                const [one, other] = [crowds[i], crowds[k]];
                if (one.region !== other.region || apart(one.at, other.at) > BLOCK_SIZE * resolution) continue;
                const members = [...one.members, ...other.members];
                crowds[i] = { members, at: middleOf(members), region: one.region };
                crowds.splice(k, 1);
                // It moved, so it may reach others now
                k = i;
            }
        }

        const joined = new Map(crowds.map((crowd) => [crowd, [...crowd.members]]));
        const alone = loose.filter((pin) => {
            const region = this.regions && this.regionOf(pin);
            const crowd = crowds.find(
                (candidate) => candidate.region === region && apart(candidate.at, pointOf(pin).getCoordinates()) <= BEHIND_BLOCK * resolution,
            );
            if (crowd) joined.get(crowd)?.push(pin);
            return !crowd;
        });

        const reach = sameSpotReach(this.zoom);
        const groups: Feature<Geometry>[][] = [];
        for (let left = alone; left.length > 0; ) {
            const [first, ...others] = left;
            const isClose = (pin: Feature<Geometry>) =>
                reach !== null && apart(pointOf(pin).getCoordinates(), pointOf(first).getCoordinates()) <= reach;
            groups.push([first, ...others.filter(isClose)]);
            left = others.filter((pin) => !isClose(pin));
        }
        const singles = groups.filter((members) => members.length === 1);
        const cleared = clearNames(
            [...[...joined].map(([, members]) => members), ...groups.filter((members) => members.length > 1)].map((members) => ({
                members,
                at: middleOf(members),
                home: this.regions && this.regionOf(members[0]),
            })),
            {
                names,
                pins: singles.map(middleOf),
                resolution,
                homeAt: (spot) => pinRegionAt(spot, this.regions ?? [], resolution) ?? null,
            },
        );
        this.features = [...rest, ...[...cleared, ...singles.map((members) => ({ members, at: middleOf(members) }))].map(({ members, at: [x, z] }) => {
            const cluster = this.createCluster(members, [x, z, x, z]);
            pointOf(cluster).setCoordinates([x, z]);
            return cluster;
        })];
    }

    private recluster(): void {
        if (prefersReducedMotion()) {
            this.stopAnimation();
            super.refresh();
            return;
        }

        // Where everything is drawn right now, so a new change carries on smoothly from a running animation
        const before = this.drawnClusters();
        this.stopAnimation();
        super.refresh();
        this.startAnimation(before);
    }

    private drawnClusters(): DrawnCluster[] {
        return (this.features ?? [])
            .filter((cluster) => !cluster.get(CLUSTER_GHOST))
            .map((cluster) => ({
                members: membersOf(cluster),
                at: pointOf(cluster).getCoordinates(),
                region: cluster.get(CLUSTER_REGION) as RegionShape | undefined,
            }));
    }

    private startAnimation(before: DrawnCluster[]): void {
        try {
            this.animate(before);
        } catch (error) {
            // The animation is decoration: never let it stop the clusters from rendering
            console.error("Cluster animation failed", error);
            this.stopAnimation();
        }
    }

    private animate(before: DrawnCluster[]): void {
        const { moves, leftovers } = planTransition(before, this.drawnClusters());
        const flights: Flight[] = [];
        for (const [index, move] of moves.entries()) {
            const feature = this.features[index];
            if (move) flights.push({ feature, ...move, to: pointOf(feature).getCoordinates() });
        }
        const ghosts = leftovers.map(({ members, motion, from, to }) => {
            const geometry = new Point(from);
            geometry.set(CLUSTER_GHOST, true, true);
            // A group that splits keeps its own list of pins, so it still knows it was a whole region
            const region = before.find((cluster) => cluster.members === members)?.region;
            const feature = new Feature<Geometry>({ geometry, features: members, [CLUSTER_GHOST]: true, [CLUSTER_REGION]: region });
            flights.push({ feature, motion, from, to });
            return feature;
        });
        if (flights.length === 0) return;

        // Registered before touching any feature, so stopAnimation() can always undo a failed start
        const animation: ClusterAnimation = { frame: 0, flights, ghosts };
        this.animation = animation;

        const draw = (t: number) => {
            for (const { feature, motion, from, to } of flights) {
                const k = travelled(motion, t);
                feature.set(CLUSTER_LOOK, motionLook(motion, t), true);
                pointOf(feature).setCoordinates([from[0] + (to[0] - from[0]) * k, from[1] + (to[1] - from[1]) * k]);
            }
        };
        draw(0);
        if (ghosts.length > 0) this.addFeatures(ghosts);

        const start = performance.now();
        const step = (now: number) => {
            if (this.animation !== animation) return;
            const t = Math.min(1, Math.max(0, (now - start) / ANIMATION_MS));
            if (t < 1) {
                draw(t);
                animation.frame = requestAnimationFrame(step);
            } else {
                this.stopAnimation();
            }
        };
        animation.frame = requestAnimationFrame(step);
    }

    /** Ends the running animation, putting everything where it belongs. */
    private stopAnimation(): void {
        const animation = this.animation;
        if (!animation) return;
        this.animation = null;
        cancelAnimationFrame(animation.frame);

        const ghosts = new Set(animation.ghosts);
        for (const { feature, to } of animation.flights) {
            if (ghosts.has(feature)) {
                if (this.hasFeature(feature)) this.removeFeature(feature);
            } else {
                feature.unset(CLUSTER_LOOK, true);
                pointOf(feature).setCoordinates(to);
            }
        }
    }

    /** The whole zoom level the current clusters were computed for. */
    getZoom(): number | undefined {
        return this.zoom;
    }
}

export interface RLayerZoomClusterProps extends Omit<RLayerClusterProps, "distance" | "style"> {
    fewestForZoom?: (zoom: number) => number;
    distanceForZoom: (zoom: number) => number;
    style: StyleLike;
}

/** rlayers `RLayerCluster` backed by a {@link ZoomCluster}. Accepts JSX `<RFeature>` children. */
export class RLayerZoomCluster extends RLayerCluster {
    declare props: Readonly<RLayerZoomClusterProps & { children?: React.ReactNode }>;
    declare source: ZoomCluster;

    protected override createSource(props: Readonly<RLayerClusterProps>): BaseObject[] {
        const { distanceForZoom, fewestForZoom, style } = props as unknown as RLayerZoomClusterProps;
        this.cluster = new SourceVector<Feature<Geometry>>({ features: props.features });
        this.source = new ZoomCluster({ source: this.cluster, distanceForZoom, fewestForZoom });
        this.ol = new LayerVector<SourceVector<Feature<Geometry>>, Feature<Geometry>>({
            ...props,
            source: this.source,
            style,
            // Otherwise the pins hold still until a zoom or drag ends, and groups only split after it
            updateWhileAnimating: true,
            updateWhileInteracting: true,
        });
        return [this.ol, this.source, this.cluster];
    }
}
