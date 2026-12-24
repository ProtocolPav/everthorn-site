export interface ScreenPoint {
    x: number;
    y: number;
}

/** The far side of the cone: a flat line on the screen. */
export interface AimTarget {
    left: number;
    right: number;
    y: number;
}

/**
 * Whether a mouse that went from one point to the next is on its way down to the target. Picture a cone
 * from the first point to both ends of the target: moving anywhere inside it counts.
 */
export function isAimingAt(from: ScreenPoint, to: ScreenPoint, target: AimTarget): boolean {
    const down = to.y - from.y;
    if (down <= 0) return false;
    const landsAt = from.x + ((to.x - from.x) * (target.y - from.y)) / down;
    return landsAt >= target.left && landsAt <= target.right;
}
