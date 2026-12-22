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
import { LEGACY_ZOOM_OFFSET } from "@/components/features/map/lib/projections.ts";

/** Whole OL zoom level for a resolution (fractional zooms round down, like Leaflet's zoom levels). */
export function zoomForResolution(resolution: number): number {
    return Math.floor(LEGACY_ZOOM_OFFSET - Math.log2(resolution) + 1e-6);
}

function resolutionForZoom(zoom: number): number {
    return 2 ** (LEGACY_ZOOM_OFFSET - zoom);
}

/** Property of a cluster and its point: it's only drawn while groups split or merge, and gone after. */
export const CLUSTER_GHOST = "clusterGhost";
/** Feature property: how a cluster looks while groups split or merge. */
export const CLUSTER_LOOK = "clusterLook";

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
    /** Set when the next re-cluster comes from a zoom change (and should animate). */
    private zoomChanged = false;
    private animation: ClusterAnimation | null = null;
    /** What was drawn before pins started to come or go, until that change animates. */
    private before: PinCluster<Feature<Geometry>>[] | null = null;

    constructor({ distanceForZoom, ...options }: ZoomClusterOptions) {
        super(options);
        this.distanceForZoom = distanceForZoom;
    }

    override loadFeatures(extent: Extent, resolution: number, projection: Projection): void {
        const zoom = zoomForResolution(resolution);
        if (zoom !== this.zoom) {
            this.zoomChanged = this.zoom !== undefined;
            this.zoom = zoom;
            this.distance = this.distanceForZoom(zoom);
        }
        super.loadFeatures(extent, resolutionForZoom(zoom), projection);
    }

    /**
     * Re-clusters, and animates how the old groups turn into the new ones (see `planTransition`): when the
     * zoom changes, and when pins come or go, like when a kind is shown or hidden.
     */
    override refresh(): void {
        const zoomChanged = this.zoomChanged;
        this.zoomChanged = false;
        if (prefersReducedMotion()) {
            this.stopAnimation();
            super.refresh();
            return;
        }

        // Where everything is drawn right now, so a new change carries on smoothly from a running animation
        const before = this.before ?? this.drawnClusters();
        this.stopAnimation();
        super.refresh();
        if (zoomChanged) {
            this.before = null;
            this.startAnimation(before);
        } else if (!this.before) {
            // Pins come and go one at a time, each with a refresh. Animate them as one change
            this.before = before;
            queueMicrotask(() => {
                this.before = null;
                this.startAnimation(before);
            });
        }
    }

    private drawnClusters(): PinCluster<Feature<Geometry>>[] {
        return (this.features ?? [])
            .filter((cluster) => !cluster.get(CLUSTER_GHOST))
            .map((cluster) => ({ members: membersOf(cluster), at: pointOf(cluster).getCoordinates() }));
    }

    private startAnimation(before: PinCluster<Feature<Geometry>>[]): void {
        try {
            this.animate(before);
        } catch (error) {
            // The animation is decoration: never let it stop the clusters from rendering
            console.error("Cluster animation failed", error);
            this.stopAnimation();
        }
    }

    private animate(before: PinCluster<Feature<Geometry>>[]): void {
        const { moves, leftovers } = planTransition(before, this.drawnClusters());
        const flights: Flight[] = [];
        for (const [index, move] of moves.entries()) {
            const feature = this.features[index];
            if (move) flights.push({ feature, ...move, to: pointOf(feature).getCoordinates() });
        }
        const ghosts = leftovers.map(({ members, motion, from, to }) => {
            const geometry = new Point(from);
            geometry.set(CLUSTER_GHOST, true, true);
            const feature = new Feature<Geometry>({ geometry, features: members, [CLUSTER_GHOST]: true });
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
