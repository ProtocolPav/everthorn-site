import React from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import type { Coordinate } from "ol/coordinate";

import { MapOverlay } from "@/components/features/map/core/map-overlay.tsx";

interface MapPopupProps {
    open: boolean;
    /** Minecraft `[x, z]` of the marker. */
    position: Coordinate;
    /** Pixel offset of the popup's bottom-center from the marker point. */
    offset?: [number, number];
    children: React.ReactNode;
}

/** Leaflet used autoPanPadding [11, 60]; OL takes a single margin. */
const AUTO_PAN_MARGIN = 60;

/** From the card's bottom edge down to the middle of its pin, where the card grows from. */
const PIN_BELOW = 18;

/**
 * A card that grows out of its marker and shrinks back into it, the equivalent of a Leaflet `<Popup>`.
 * Opening/closing is driven by the map-wide selection (see `useMapInteraction`).
 */
function MapPopup({ open, position, offset = [0, -30], children }: MapPopupProps) {
    const reducedMotion = useReducedMotion();

    return (
        <AnimatePresence>
            {open && (
                <MapOverlay
                    position={position}
                    positioning="bottom-center"
                    offset={offset}
                    autoPan={AUTO_PAN_MARGIN}
                    stopEvent={true}
                    className="map-popup"
                >
                    <motion.div
                        data-slot="map-popup"
                        className="rounded-xl shadow-2xl shadow-black/50 will-change-transform"
                        style={{ transformOrigin: `50% calc(100% + ${PIN_BELOW}px)` }}
                        initial={{ opacity: 0, scale: reducedMotion ? 1 : 0.5 }}
                        animate={{
                            opacity: 1,
                            scale: 1,
                            transition: {
                                // A touch of bounce, like the pins when they land
                                type: "spring",
                                visualDuration: 0.25,
                                bounce: 0.2,
                                // Solid well before it's full size, so the growing shows
                                opacity: { duration: 0.08, ease: "linear" },
                            },
                        }}
                        exit={{
                            opacity: 0,
                            scale: reducedMotion ? 1 : 0.8,
                            transition: { duration: 0.14, ease: "easeIn" },
                        }}
                    >
                        {children}
                    </motion.div>
                </MapOverlay>
            )}
        </AnimatePresence>
    );
}

export { MapPopup };
