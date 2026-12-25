/** The paragraph, heading or image at the top of the screen, just before the page opened for writing or closed again. */
let noted: { block: number; top: number; at: number } | null = null;
let stopHolding: (() => void) | null = null;

/** Longer than this and it was for a switch that never came. */
const FORGET_AFTER = 1500;
/** Images take a moment to get their height back, and push the text down when they do. */
const SETTLE_TIME = 3000;

function findBlocks(): Element[] {
    return [...(document.querySelector('[data-slot="wiki-plate"] [data-slate-editor]')?.children ?? [])];
}

/** Call before switching between reading and writing. At the very top the page just stays at the top. */
export function noteTextPlace(): void {
    noted = null;
    stopHolding?.();
    if (window.scrollY <= 0) return;
    const blocks = findBlocks();
    const block = blocks.findIndex((element) => element.getBoundingClientRect().bottom > 0);
    if (block !== -1) noted = { block, top: blocks[block].getBoundingClientRect().top, at: performance.now() };
}

/**
 * Call once the other one is there: scrolls so the same words are where they were,
 * and keeps them there until the page has settled or the person scrolls.
 */
export function putTextBack(): void {
    const before = noted;
    noted = null;
    if (!before || performance.now() - before.at > FORGET_AFTER) return;

    const hold = () => {
        const block = findBlocks()[before.block];
        if (block) window.scrollBy({ top: block.getBoundingClientRect().top - before.top, behavior: "instant" });
    };
    hold();

    // The browser would hold on to something else on the screen, and the two would pull at the page in turns.
    const root = document.documentElement;
    root.style.overflowAnchor = "none";
    const observer = new ResizeObserver(hold);
    observer.observe(document.body);
    const takeOver = ["wheel", "touchstart", "pointerdown", "keydown"] as const;
    const stop = () => {
        clearTimeout(timer);
        observer.disconnect();
        root.style.overflowAnchor = "";
        takeOver.forEach((event) => window.removeEventListener(event, stop));
        stopHolding = null;
    };
    const timer = setTimeout(stop, SETTLE_TIME);
    takeOver.forEach((event) => window.addEventListener(event, stop, { passive: true }));
    stopHolding = stop;
}
