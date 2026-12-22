import { describe, expect, it, vi } from "vitest";

import { EditHistory, type Edit } from "@/components/features/map/lib/edit-history";

function setup() {
    const log: string[] = [];
    const onError = vi.fn();
    const edit = (label: string): Edit => ({
        label,
        apply: () => void log.push(`+${label}`),
        revert: () => void log.push(`-${label}`),
    });
    return { log, onError, edit, history: new EditHistory(onError) };
}

describe("edit history", () => {
    it("takes changes back from the last one, and does them again", async () => {
        const { log, edit, history } = setup();
        await history.run(edit("a"));
        await history.run(edit("b"));
        expect(history.getState()).toEqual({ undo: "b", redo: null, saving: false });
        await history.undo();
        await history.undo();
        await history.redo();
        expect(log).toEqual(["+a", "+b", "-b", "-a", "+a"]);
        expect(history.getState()).toEqual({ undo: "a", redo: "b", saving: false });
    });

    it("forgets what was undone after a new change", async () => {
        const { edit, history } = setup();
        await history.run(edit("a"));
        await history.undo();
        await history.run(edit("b"));
        expect(history.getState()).toMatchObject({ undo: "b", redo: null });
    });

    it("waits for a change to be saved before undoing it", async () => {
        const { log, edit, history } = setup();
        let finish = () => {};
        const slow = { ...edit("slow"), apply: () => new Promise<void>((resolve) => (finish = resolve)).then(() => void log.push("+slow")) };
        const saved = history.run(slow);
        const undone = history.undo();
        expect(history.getState().saving).toBe(true);
        finish();
        await Promise.all([saved, undone]);
        expect(log).toEqual(["+slow", "-slow"]);
    });

    it("doesn't keep a change that failed, but lets a failed undo be tried again", async () => {
        const { edit, history, onError } = setup();
        expect(await history.run({ ...edit("bad"), apply: () => Promise.reject(new Error("no")) })).toBe(false);
        expect(history.getState().undo).toBeNull();
        await history.run({ ...edit("stuck"), revert: () => Promise.reject(new Error("no")) });
        expect(await history.undo()).toBe(false);
        expect(history.getState()).toEqual({ undo: "stuck", redo: null, saving: false });
        expect(onError).toHaveBeenCalledTimes(2);
    });

    it("does nothing when there's nothing to undo or redo", async () => {
        const { history, onError } = setup();
        await history.undo();
        await history.redo();
        expect(onError).not.toHaveBeenCalled();
    });
});
