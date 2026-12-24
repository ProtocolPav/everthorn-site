import { formatDistanceToNowStrict } from "date-fns";

import type { InteractionOut } from "@/api/nexuscore/model";
import { formatNamespacedId } from "@/config/minecraft-options.ts";

/** What each type of interaction is called, and its colour. */
export const ACTION_LOOK: Record<InteractionOut["type"], { verb: string; tone: "grey" | "red" | "violet" }> = {
    mine: { verb: "Mined", tone: "grey" },
    place: { verb: "Placed", tone: "grey" },
    kill: { verb: "Killed", tone: "grey" },
    use: { verb: "Used", tone: "grey" },
    die: { verb: "Died to", tone: "red" },
    scriptevent: { verb: "Script event", tone: "violet" },
};

/** Repeats of the same action on the same thing within this gap become one row. */
const GROUP_GAP_MS = 60_000;

export interface InteractionGroup {
    /** The newest interaction in the group. */
    latest: InteractionOut;
    count: number;
}

/**
 * Folds runs of the same type and block or mob, each within a minute of the
 * last, into one group with a count. Input is newest first; order is kept,
 * so anything different breaks the run. Deaths are never grouped.
 */
export function groupInteractions(newestFirst: InteractionOut[]): InteractionGroup[] {
    const groups: InteractionGroup[] = [];
    let previousTime = 0;

    for (const interaction of newestFirst) {
        const time = new Date(interaction.time).getTime();
        const last = groups[groups.length - 1];
        const repeats =
            last &&
            interaction.type !== "die" &&
            last.latest.type === interaction.type &&
            last.latest.reference === interaction.reference &&
            previousTime - time <= GROUP_GAP_MS;

        if (repeats) last.count += 1;
        else groups.push({ latest: interaction, count: 1 });
        previousTime = time;
    }

    return groups;
}

/** The id of a group's marker on the map. */
export function actionId({ latest }: InteractionGroup): string {
    return `action:${latest.interaction_id}`;
}

/** Where each group happened, for the map: "Mined Stone ×24 · 4 minutes ago", at its newest block. */
export function actionsOnMap(groups: InteractionGroup[]) {
    return groups.map((group) => {
        const { latest, count } = group;
        const { verb, tone } = ACTION_LOOK[latest.type];
        const what = `${verb} ${formatNamespacedId(latest.reference)}${count > 1 ? ` ×${count}` : ""}`;
        return {
            id: actionId(group),
            coordinates: latest.coordinates,
            dimension: latest.dimension,
            label: `${what} · ${formatDistanceToNowStrict(new Date(latest.time), { addSuffix: true })}`,
            tone,
        };
    });
}
