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
import { LEGACY_ZOOM_OFFSET, zoomForResolution } from "@/components/features/map/lib/projections.ts";
import { crowdedNames, measureName } from "@/components/features/map/lib/region-names.ts";
import { GATHERED_UP_TO, regionAt, type RegionShape } from "@/components/features/map/lib/regions.ts";

function resolutionForZoom(zoom: number): number {
    return 2 ** (LEGACY_ZOOM_OFFSET - zoom);
}

/** Property of a cluster and its point: it's only drawn while groups split or merge, and gone after. */
export const CLUSTER_GHOST = "clusterGhost";
/** Feature property: how a cluster looks while groups split or merge. */
export const CLUSTER_LOOK = "clusterLook";
/** Feature property: the region (`RegionShape`) whose pins are all gathered in this cluster. */
export const CLUSTER_REGION = "clusterRegion";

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
}

/**
 * `ol/source/Cluster` that clusters once per whole zoom level instead of on every resolution change.
 * With smooth (fractional) zoom the stock source would re-cluster every animation frame and
 * make markers flicker; Leaflet.markercluster also clusters per zoom level.
 */
export class ZoomCluster extends Cluster<Feature<Geometry>> {
    private readonly distanceForZoom: (zoom: number) => number;
    private zoom: number | undefined;
    private animation: ClusterAnimation | null = null;
    /** The map is about to draw, so a refresh can't wait. */
    private drawing = false;
    private refreshQueued = false;
    private regions: RegionShape[] | null = null;
    /** Ids of the regions whose name has no room next to the others and the groups. */
    crowded = new Set<string>();
    /** Which region each pin is in. Pins don't move. */
    private regionOfPin = new WeakMap<Feature<Geometry>, RegionShape | null>();

    constructor({ distanceForZoom, ...options }: ZoomClusterOptions) {
        super(options);
        this.distanceForZoom = distanceForZoom;
    }

    override loadFeatures(extent: Extent, resolution: number, projection: Projection): void {
        const zoom = zoomForResolution(resolution);
        if (zoom !== this.zoom) {
            this.zoom = zoom;
            this.distance = this.distanceForZoom(zoom);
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
     * Keeps groups inside these regions, and zoomed out gathers all of a region's pins where its name is.
     * `null` groups pins without looking at regions.
     */
    setRegions(regions: RegionShape[] | null): void {
        if (regions === this.regions) return;
        this.regions = regions;
        this.regionOfPin = new WeakMap();
        this.refresh();
    }

    private regionOf(pin: Feature<Geometry>): RegionShape | null {
        let region = this.regionOfPin.get(pin);
        if (region === undefined) {
            region = regionAt(pointOf(pin).getCoordinates(), this.regions ?? []) ?? null;
            this.regionOfPin.set(pin, region);
        }
        return region;
    }

    /** Like the stock one, but pins only join others of their own region. */
    protected override cluster(): void {
        this.crowded = new Set();
        if (!this.regions) {
            super.cluster();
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
            const isGathered = gathers && region !== null;
            const [x, z] = pointOf(pin).getCoordinates();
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

        if (gathers) {
            const blocks = this.features
                .filter((cluster) => membersOf(cluster).length > 1 && !cluster.get(CLUSTER_REGION))
                .map((cluster) => pointOf(cluster).getCoordinates());
            const resolution = this.resolution;
            this.crowded = crowdedNames(this.regions, blocks, resolution, ({ region, name }) => {
                const layout = measureName(region.name, name.width, 1 / resolution, true);
                return { width: layout?.width ?? 0, height: layout?.size ?? 0 };
            });
        }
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
    distanceForZoom: (zoom: number) => number;
    style: StyleLike;
}

/** rlayers `RLayerCluster` backed by a {@link ZoomCluster}. Accepts JSX `<RFeature>` children. */
export class RLayerZoomCluster extends RLayerCluster {
    declare props: Readonly<RLayerZoomClusterProps & { children?: React.ReactNode }>;
    declare source: ZoomCluster;

    protected override createSource(props: Readonly<RLayerClusterProps>): BaseObject[] {
        const { distanceForZoom, style } = props as unknown as RLayerZoomClusterProps;
        this.cluster = new SourceVector<Feature<Geometry>>({ features: props.features });
        this.source = new ZoomCluster({ source: this.cluster, distanceForZoom });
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
