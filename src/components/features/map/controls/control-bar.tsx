import React from "react";
import { Link } from "@tanstack/react-router";
import { PushPinIcon, StackIcon } from "@phosphor-icons/react";
import { motion, useReducedMotion } from "motion/react";

import { Button } from "@/components/ui/button";
import { useExpandingBar } from "@/components/features/map/hooks/use-expanding-bar.ts";
import { cn } from "@/lib/utils";
import { CoordinatesControl } from "./coords-control";
import { LayersPanel } from "./layers-panel";
import { PinsPanel } from "./pins-panel";

type PanelId = "layers" | "pins";

type ControlBarProps = Omit<React.ComponentProps<typeof PinsPanel>, "layer"> & React.ComponentProps<typeof LayersPanel>;

const BAR_BUTTON = "rounded-lg hover:bg-white/15 active:scale-95 focus-visible:ring-2 focus-visible:ring-white/70 dark:hover:bg-white/15";

function BarButton({ className, ...props }: React.ComponentProps<typeof Button>) {
    return (
        <Button
            variant="ghost"
            className={cn(
                BAR_BUTTON,
                "min-w-9 gap-1.5 bg-white/8 px-2 font-minecraft-seven touch-manipulation aria-expanded:bg-white/20 has-[>svg]:px-2 dark:aria-expanded:bg-white/20",
                className,
            )}
            {...props}
        />
    );
}

/** Grows to its content's height, and keeps showing the last panel while it folds away. */
function ExpandingPanel({ id, openId, children }: { id: string; openId: PanelId | null; children: (panel: PanelId) => React.ReactNode }) {
    const reducedMotion = useReducedMotion();
    const [shownId, setShownId] = React.useState(openId);
    const [height, setHeight] = React.useState(0);
    if (openId && openId !== shownId) setShownId(openId);

    const measure = React.useCallback((content: HTMLDivElement | null) => {
        if (!content) return;
        const observer = new ResizeObserver(() => setHeight(content.offsetHeight));
        observer.observe(content);
        return () => observer.disconnect();
    }, []);

    return (
        <motion.div
            id={id}
            data-slot="map-control-panel"
            inert={!openId}
            // As round as what's inside, so the growing edge never cuts it off square
            className="mx-1 overflow-hidden rounded-lg"
            initial={false}
            animate={{ height: openId ? height : 0, marginBottom: openId ? 4 : 0 }}
            transition={
                // Opening eases out softly. Closing must not: a slow finish leaves a strip of the panel hanging out
                openId ? { duration: reducedMotion ? 0 : 0.28, ease: [0.16, 1, 0.3, 1] } : { duration: reducedMotion ? 0 : 0.16, ease: "easeIn" }
            }
            onAnimationComplete={() => {
                if (!openId) setShownId(null);
            }}
        >
            {shownId && (
                <div
                    ref={measure}
                    className={cn(
                        "max-h-[calc(100dvh-5rem)] overflow-y-auto overscroll-contain transition-opacity duration-100",
                        !openId && "opacity-0",
                    )}
                >
                    <div key={shownId} className="animate-in fade-in-0 slide-in-from-top-2 duration-200 motion-reduce:animate-none">
                        {children(shownId)}
                    </div>
                </div>
            )}
        </motion.div>
    );
}

/** The map's controls. The bar is its own menu: it grows downwards to show the layers or the pins. */
export function ControlBar({ layers, update_layers, time, set_time, ...pinsProps }: ControlBarProps) {
    const panelId = React.useId();
    const { openId, barProps, triggerProps } = useExpandingBar<PanelId>();
    const activeLayer = layers.find((layer) => layer.visible);
    const visibleCount = pinsProps.pins.filter((pin) => pin.visible).length;

    // Sits on top of the map viewport (not inside it), so its clicks, drags and wheel never reach the map
    return (
        <div
            {...barProps}
            data-slot="map-control-bar"
            data-open={!!openId}
            className="absolute top-0 left-0 z-20 m-2.5 w-[280px] rounded-xl border border-white/20 bg-background/60 shadow-sm backdrop-blur-sm transition-[background-color,box-shadow] duration-200 data-[open=true]:bg-background/75 data-[open=true]:shadow-xl"
        >
            <div className="flex items-center gap-1 p-1">
                <Button asChild variant="ghost" size="icon" className={BAR_BUTTON}>
                    <Link to="/" aria-label="Back to the Everthorn home page" title="Home">
                        <img src="https://cdn.everthorn.net/img/everthorn-logo-2026.png" alt="" className="size-7" />
                    </Link>
                </Button>

                <CoordinatesControl />

                <BarButton
                    {...triggerProps("layers")}
                    aria-controls={panelId}
                    aria-label={activeLayer ? `Map layer: ${activeLayer.name}` : "Map layers"}
                >
                    {activeLayer?.image ? (
                        <img src={activeLayer.image} alt="" className="size-5 object-contain" />
                    ) : (
                        <StackIcon weight="fill" className="size-5" />
                    )}
                </BarButton>
                <BarButton
                    {...triggerProps("pins")}
                    aria-controls={panelId}
                    aria-label={`Map pins: ${visibleCount} of ${pinsProps.pins.length} kinds shown`}
                >
                    <PushPinIcon weight="fill" className="size-5" />
                    <span className="text-sm leading-none tabular-nums">{visibleCount}</span>
                </BarButton>
            </div>

            <ExpandingPanel id={panelId} openId={openId}>
                {(panel) =>
                    panel === "layers" ? (
                        <LayersPanel layers={layers} update_layers={update_layers} time={time} set_time={set_time} />
                    ) : (
                        <PinsPanel {...pinsProps} layer={activeLayer?.id ?? "overworld"} />
                    )
                }
            </ExpandingPanel>
        </div>
    );
}
