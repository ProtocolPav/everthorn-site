import { PushPinIcon, TagIcon } from "@phosphor-icons/react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { MapMenu, MapMenuRow } from "@/components/features/map/controls/map-menu.tsx";
import type { Toggle } from "@/components/features/map/types";
import { cn } from "@/lib/utils";

interface PinsControlProps {
    pins: Toggle[];
    update_pins: (id: string, toggle_label?: boolean) => void;
    /** Undefined until it's known. */
    online_players?: number;
    /** Ids of the pins whose data couldn't be loaded or refreshed. */
    failed_pins: string[];
}

/** Shows or hides the names next to one kind of pin. */
function LabelToggle({ pin, onToggle }: { pin: Toggle; onToggle: () => void }) {
    const shown = !!pin.label_visible;

    return (
        <Button
            variant="secondary"
            size="sm"
            aria-pressed={shown}
            aria-label={`${pin.name} names on the map`}
            title={shown ? "Hide names" : "Show names"}
            disabled={!pin.visible}
            className={cn(
                "mr-2 h-7 gap-1 rounded-lg border px-1.5 text-[10px] font-semibold shadow-sm touch-manipulation bg-gradient-to-br active:scale-95 pointer-coarse:h-9 pointer-coarse:px-2.5",
                shown
                    ? "border-amber-500/30 from-amber-500/25 to-amber-500/15 text-amber-700 hover:from-amber-500/35 hover:to-amber-500/25 dark:text-amber-300"
                    : "border-border/40 from-muted/40 to-muted/20 hover:from-muted/60 hover:to-muted/40",
            )}
            onClick={onToggle}
        >
            <TagIcon weight={shown ? "fill" : "regular"} className="size-3" />
            <span className={cn(!shown && "line-through opacity-60")}>Aa</span>
        </Button>
    );
}

export function PinsControl({ pins, update_pins, online_players, failed_pins }: PinsControlProps) {
    const visibleCount = pins.filter((pin) => pin.visible).length;

    const statusOf = (pin: Toggle) => {
        if (!pin.visible) return { status: "Hidden", tone: "off" } as const;
        if (failed_pins.includes(pin.id)) return { status: "Can't update, retrying", tone: "amber" } as const;
        if (pin.id === "players" && online_players !== undefined) {
            return { status: `Visible · ${online_players} online`, tone: "green" } as const;
        }
        return { status: "Visible", tone: "green" } as const;
    };

    return (
        <MapMenu
            id="pins"
            icon={PushPinIcon}
            title="Map pins"
            summary={
                <Badge variant="outline" className="h-5 px-1.5 text-[9px] font-semibold tabular-nums">
                    {visibleCount}/{pins.length}
                </Badge>
            }
            footer="Aa shows or hides names on the map"
            triggerLabel={`Map pins: ${visibleCount} of ${pins.length} kinds shown`}
            trigger={
                <>
                    <PushPinIcon weight="fill" className="size-5 text-primary drop-shadow-sm" />
                    <span className="text-sm leading-none tabular-nums text-foreground">{visibleCount}</span>
                </>
            }
        >
            {pins.map((pin) => (
                <MapMenuRow
                    key={pin.id}
                    item={pin}
                    {...statusOf(pin)}
                    onSelect={() => update_pins(pin.id)}
                    action={
                        pin.label_visible !== undefined && (
                            <LabelToggle pin={pin} onToggle={() => update_pins(pin.id, true)} />
                        )
                    }
                />
            ))}
        </MapMenu>
    );
}
