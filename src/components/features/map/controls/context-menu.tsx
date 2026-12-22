import { useEffect, useRef, useState } from "react";
import { useOL } from "rlayers";
import type { Positioning } from "ol/Overlay";
import type { Coordinate } from "ol/coordinate";
import { CheckIcon, CopyIcon, LinkIcon, TerminalWindowIcon, type Icon } from "@phosphor-icons/react";
import { toast } from "sonner";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { MapOverlay } from "@/components/features/map/core/map-overlay.tsx";
import { spotCoordinates, spotLink, teleportCommand } from "@/components/features/map/lib/map-spot.ts";
import { toLegacyZoom } from "@/components/features/map/lib/projections.ts";
import type { Toggle } from "@/components/features/map/types";

/** Touch long-press that opens the menu (iOS Safari never fires `contextmenu`). */
const LONG_PRESS_MS = 500;
const LONG_PRESS_TOLERANCE_PX = 10;

/** Room the menu needs next to the spot. With less, it opens to the other side. */
const MENU_ROOM = { width: 260, height: 60 };

const COPIED_MS = 1500;

/** The corner that touches the spot: square, and where the menu grows from. */
const CORNER: Partial<Record<Positioning, string>> = {
    "top-left": "origin-top-left rounded-tl-none",
    "top-right": "origin-top-right rounded-tr-none",
    "bottom-left": "origin-bottom-left rounded-bl-none",
    "bottom-right": "origin-bottom-right rounded-br-none",
};

interface CopyActionProps {
    icon: Icon;
    /** What is copied, e.g. "Coordinates". */
    label: string;
    getText: () => string;
    children?: React.ReactNode;
}

function CopyAction({ icon: ActionIcon, label, getText, children }: CopyActionProps) {
    const [copied, setCopied] = useState(false);
    const timer = useRef<number | undefined>(undefined);
    useEffect(() => () => window.clearTimeout(timer.current), []);

    async function copy() {
        const text = getText();
        try {
            // Missing on pages without https
            await navigator.clipboard.writeText(text);
        } catch {
            toast.error(`Couldn't copy ${label.toLowerCase()}`, { description: text });
            return;
        }
        toast.success(`${label} copied`, { description: text });
        setCopied(true);
        window.clearTimeout(timer.current);
        timer.current = window.setTimeout(() => setCopied(false), COPIED_MS);
    }

    const StateIcon = copied ? CheckIcon : ActionIcon;

    return (
        <Button
            variant="ghost"
            aria-label={`Copy ${label.toLowerCase()}`}
            title={`Copy ${label.toLowerCase()}`}
            onClick={copy}
            className="h-8 min-w-8 gap-1.5 rounded-md bg-white/8 px-2 font-minecraft-seven text-[13px] pointer-coarse:h-9 pointer-coarse:min-w-9 pointer-coarse:px-2.5 tabular-nums touch-manipulation hover:bg-white/15 active:scale-95 focus-visible:ring-2 focus-visible:ring-white/70 has-[>svg]:px-2 pointer-coarse:has-[>svg]:px-2.5 dark:hover:bg-white/15"
        >
            {children}
            <StateIcon key={String(copied)} weight="bold" className="size-3.5 animate-in zoom-in-50 duration-150 motion-reduce:animate-none" />
        </Button>
    );
}

interface ContextMenuProps {
    layer: Toggle;
    /** Teleporting needs operator rights in the game. */
    canTeleport: boolean;
}

interface OpenMenu {
    position: Coordinate;
    positioning: Positioning;
}

/** Right-click (or long-press) the map to copy that spot's coordinates, a command or a link to it. */
function ContextMenu({ layer, canTeleport }: ContextMenuProps) {
    const { map } = useOL();
    const reducedMotion = useReducedMotion();
    const [menu, setMenu] = useState<OpenMenu | null>(null);

    useEffect(() => {
        const viewport = map.getViewport();
        if (!viewport) return;
        // When the last long-press opened the menu (0 = opened by right click)
        let longPressAt = 0;

        const openAt = (clientX: number, clientY: number, touch: boolean) => {
            const pixel = map.getEventPixel({ clientX, clientY });
            const position = map.getCoordinateFromPixel(pixel);
            const [width, height] = map.getSize() ?? [0, 0];
            if (!position) return;
            // Above a finger, which would cover it; otherwise below the mouse
            const above = touch ? pixel[1] > MENU_ROOM.height * 2 : height - pixel[1] < MENU_ROOM.height;
            const leftwards = width - pixel[0] < MENU_ROOM.width && pixel[0] > width / 2;
            setMenu({ position, positioning: `${above ? "bottom" : "top"}-${leftwards ? "right" : "left"}` });
        };

        const handleContextMenu = (e: MouseEvent) => {
            e.preventDefault();
            // Android fires contextmenu after our own long-press already opened the menu
            if (Date.now() - longPressAt < LONG_PRESS_MS) return;
            longPressAt = 0;
            openAt(e.clientX, e.clientY, false);
        };

        // Touch long-press
        let pressTimer: number | undefined;
        let pressStart: { x: number; y: number } | null = null;
        const cancelPress = () => {
            window.clearTimeout(pressTimer);
            pressStart = null;
        };
        const handlePointerDown = (e: PointerEvent) => {
            if (e.pointerType !== "touch" || !e.isPrimary) return cancelPress();
            pressStart = { x: e.clientX, y: e.clientY };
            pressTimer = window.setTimeout(() => {
                if (pressStart) {
                    longPressAt = Date.now();
                    openAt(pressStart.x, pressStart.y, true);
                }
                pressStart = null;
            }, LONG_PRESS_MS);
        };
        const handlePointerMove = (e: PointerEvent) => {
            if (!pressStart) return;
            const moved = Math.hypot(e.clientX - pressStart.x, e.clientY - pressStart.y);
            if (moved > LONG_PRESS_TOLERANCE_PX) cancelPress();
        };

        // Close on a click elsewhere, but not on the tap that ends the long-press itself
        const handleClick = () => {
            if (longPressAt && Date.now() - longPressAt < LONG_PRESS_MS * 2) return;
            setMenu(null);
        };
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === "Escape") setMenu(null);
        };

        viewport.addEventListener("contextmenu", handleContextMenu);
        viewport.addEventListener("pointerdown", handlePointerDown);
        viewport.addEventListener("pointermove", handlePointerMove);
        viewport.addEventListener("pointerup", cancelPress);
        viewport.addEventListener("pointercancel", cancelPress);
        window.addEventListener("keydown", handleKeyDown);
        map.on("click", handleClick);
        map.on("movestart", cancelPress);

        return () => {
            cancelPress();
            viewport.removeEventListener("contextmenu", handleContextMenu);
            viewport.removeEventListener("pointerdown", handlePointerDown);
            viewport.removeEventListener("pointermove", handlePointerMove);
            viewport.removeEventListener("pointerup", cancelPress);
            viewport.removeEventListener("pointercancel", cancelPress);
            window.removeEventListener("keydown", handleKeyDown);
            map.un("click", handleClick);
            map.un("movestart", cancelPress);
        };
    }, [map]);

    const x = Math.floor(menu?.position[0] ?? 0);
    const z = Math.floor(menu?.position[1] ?? 0);
    const spot = { x, y: layer.height ?? 0, z, layer: layer.id };

    return (
        <AnimatePresence>
            {menu && (
                <MapOverlay key={`${x},${z}`} position={menu.position} positioning={menu.positioning} stopEvent={true}>
                    <motion.div
                        data-slot="map-context-menu"
                        className={cn(
                            "flex gap-0.5 rounded-lg border border-white/20 bg-background/75 p-0.5 shadow-xl backdrop-blur-sm",
                            CORNER[menu.positioning],
                        )}
                        initial={{ opacity: 0, scale: reducedMotion ? 1 : 0.8 }}
                        animate={{ opacity: 1, scale: 1, transition: { duration: 0.2, ease: [0.16, 1, 0.3, 1] } }}
                        exit={{ opacity: 0, scale: reducedMotion ? 1 : 0.9, transition: { duration: 0.12, ease: "easeIn" } }}
                    >
                        <CopyAction icon={CopyIcon} label="Coordinates" getText={() => spotCoordinates(spot)}>
                            {x}, {z}
                        </CopyAction>
                        {canTeleport && (
                            <CopyAction icon={TerminalWindowIcon} label="Teleport command" getText={() => teleportCommand(spot)} />
                        )}
                        <CopyAction
                            icon={LinkIcon}
                            label="Map link"
                            getText={() => spotLink({ ...spot, zoom: toLegacyZoom(map.getView().getZoom() ?? 0) }, window.location.origin)}
                        />
                    </motion.div>
                </MapOverlay>
            )}
        </AnimatePresence>
    );
}

export { ContextMenu };
