import { useCallback, useEffect, useState } from "react";
import { getPreviewPlayers, type PreviewPlayer } from "@/lib/quest-progress-preview.ts";
import type { QuestOut, QuestProgressOut } from "@/api/nexuscore/model";

interface QuestPlayers {
    players: PreviewPlayer[];
    /** Replaces one player's progress. */
    saveProgress: (thornyId: number, progress: QuestProgressOut) => void;
    /** Applies the same edit to several players. */
    updateMany: (thornyIds: number[], edit: (progress: QuestProgressOut) => QuestProgressOut) => void;
    remove: (thornyIds: number[]) => void;
    /** Puts back a list captured earlier, for Undo. */
    restore: (players: PreviewPlayer[]) => void;
}

/**
 * The players on a quest and their progress.
 *
 * TODO(backend): there's no endpoint that lists a quest's players yet, so
 * this starts from preview data and keeps edits in memory for the session.
 * Swap the initial state for a query and the setters for the QuestProgress
 * PATCH/DELETE endpoints once nexuscore has the list endpoint.
 */
export function useQuestPlayers(quest: QuestOut | undefined): QuestPlayers {
    const [players, setPlayers] = useState<PreviewPlayer[]>(() => (quest ? getPreviewPlayers(quest) : []));

    // Another quest, or the same quest with edited objectives: start again from its data.
    useEffect(() => {
        setPlayers(quest ? getPreviewPlayers(quest) : []);
    }, [quest]);

    const saveProgress = useCallback((thornyId: number, progress: QuestProgressOut) => {
        setPlayers((current) => current.map((player) => (player.thorny_id === thornyId ? { ...player, progress } : player)));
    }, []);

    const updateMany = useCallback((thornyIds: number[], edit: (progress: QuestProgressOut) => QuestProgressOut) => {
        const ids = new Set(thornyIds);
        setPlayers((current) => current.map((player) => (ids.has(player.thorny_id) ? { ...player, progress: edit(player.progress) } : player)));
    }, []);

    const remove = useCallback((thornyIds: number[]) => {
        const ids = new Set(thornyIds);
        setPlayers((current) => current.filter((player) => !ids.has(player.thorny_id)));
    }, []);

    return { players, saveProgress, updateMany, remove, restore: setPlayers };
}
