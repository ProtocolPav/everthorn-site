/** A change that can be taken back. */
export interface Edit {
    /** What it does, e.g. "Move Spawn Town". */
    label: string;
    apply: () => void | Promise<void>;
    revert: () => void | Promise<void>;
}

export interface HistoryState {
    /** What undo takes back, or `null` when there's nothing. */
    undo: string | null;
    /** What redo does again, or `null` when there's nothing. */
    redo: string | null;
    saving: boolean;
}

interface Job {
    action: string;
    work: () => Promise<void>;
    resolve: (worked: boolean) => void;
}

/**
 * Changes in the order they were made. They're saved one after another, so an undo never overtakes the change it
 * takes back. A change that fails isn't kept, and an undo or redo that fails can be tried again.
 */
export class EditHistory {
    private readonly done: Edit[] = [];
    private undone: Edit[] = [];
    private readonly jobs: Job[] = [];
    private running = false;
    private readonly listeners = new Set<() => void>();
    private state: HistoryState = { undo: null, redo: null, saving: false };
    private readonly onError: (action: string, error: unknown) => void;

    constructor(onError: (action: string, error: unknown) => void) {
        this.onError = onError;
    }

    readonly subscribe = (listener: () => void) => {
        this.listeners.add(listener);
        return () => {
            this.listeners.delete(listener);
        };
    };

    readonly getState = () => this.state;

    /** Makes a change. Resolves to whether it worked. */
    run(edit: Edit): Promise<boolean> {
        return this.enqueue(edit.label, async () => {
            await edit.apply();
            this.done.push(edit);
            this.undone = [];
        });
    }

    undo(): Promise<boolean> {
        return this.enqueue("Undo", async () => {
            const edit = this.done.at(-1);
            if (!edit) return;
            await edit.revert();
            this.done.pop();
            this.undone.push(edit);
        });
    }

    redo(): Promise<boolean> {
        return this.enqueue("Redo", async () => {
            const edit = this.undone.at(-1);
            if (!edit) return;
            await edit.apply();
            this.undone.pop();
            this.done.push(edit);
        });
    }

    private enqueue(action: string, work: () => Promise<void>): Promise<boolean> {
        return new Promise((resolve) => {
            this.jobs.push({ action, work, resolve });
            void this.workThrough();
        });
    }

    private async workThrough(): Promise<void> {
        if (this.running) return;
        this.running = true;
        this.publish();
        for (let job = this.jobs.shift(); job; job = this.jobs.shift()) {
            let worked = true;
            try {
                await job.work();
            } catch (error) {
                worked = false;
                this.onError(job.action, error);
            }
            this.running = this.jobs.length > 0;
            this.publish();
            job.resolve(worked);
        }
    }

    private publish(): void {
        this.state = {
            undo: this.done.at(-1)?.label ?? null,
            redo: this.undone.at(-1)?.label ?? null,
            saving: this.running,
        };
        for (const listener of this.listeners) listener();
    }
}
