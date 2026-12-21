import type { InteractionOut } from "@/api/nexuscore/model";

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
