import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { BROKEN_LINE, HOTBAR, IDLE_LINE, placedLine, PROTECTED_LINE, returningLine } from "@/components/features/landing-page/config/hotbar.ts";
import { NEIGHBOURS, YOU } from "@/components/features/landing-page/config/town-people.ts";
import { SHOT_NAMES } from "@/components/features/landing-page/config/town-shots.ts";
import { GROUND } from "@/components/features/landing-page/config/town-spots.ts";
import { houseProgress, isAtPlot, shotAt, tourPosition } from "@/components/features/landing-page/lib/shot-position.ts";
import type { TownData } from "@/components/features/landing-page/lib/town-build.ts";
import { toScreen } from "@/components/features/landing-page/lib/town-camera.ts";
import type { BuildEvent, TownEngine, TownFrame } from "@/components/features/landing-page/lib/town-engine.ts";
import { clamp } from "@/components/features/landing-page/lib/town-math.ts";
import { TownContext } from "@/components/features/landing-page/town/town-context.ts";
import { paintSky, TownSky } from "@/components/features/landing-page/town/town-sky.tsx";
import { Wordmark } from "@/components/features/landing-page/town/wordmark.tsx";
import { useReducedMotion } from "@/hooks/use-reduced-motion.ts";
import { haptic } from "@/lib/haptics.ts";
import { cn } from "@/lib/utils.ts";

function loadAtlas(): Promise<HTMLImageElement> {
    const atlas = new Image();
    atlas.src = "/landing/town-tiles.png";
    return atlas.decode().then(() => atlas);
}

function planInWorker(signal: AbortSignal): Promise<TownData> {
    return new Promise((resolve, reject) => {
        const worker = new Worker(new URL("../lib/town.worker.ts", import.meta.url), { type: "module" });
        const finish = () => worker.terminate();
        signal.addEventListener("abort", finish);
        worker.onmessage = (event: MessageEvent<TownData>) => {
            finish();
            resolve(event.data);
        };
        worker.onerror = (error) => {
            finish();
            reject(new Error(error.message));
        };
    });
}

/** Tags float over a head: the neighbours' on the tour, and yours on the plot. */
const TAGS = [
    ...NEIGHBOURS.filter(({ tagIn }) => tagIn !== "never").map(({ tag, tagIn, at, height = GROUND }) => ({
        text: tag,
        stop: SHOT_NAMES.indexOf(tagIn as "people" | "quests"),
        spot: [at[0], height + 2.45, at[1]] as [number, number, number],
    })),
    { text: "you", stop: SHOT_NAMES.indexOf("home"), spot: [YOU.at[0], GROUND + 2.45, YOU.at[1]] as [number, number, number] },
];

interface TownProps {
    /** What to call the visitor on their plot. */
    visitorName?: string;
    children: React.ReactNode;
}

/**
 * The live block town behind the landing page. It stays put while the page
 * scrolls over it; a child with `data-shot` tells the camera where to go, and
 * the town only runs while a child with `data-town-window` is on screen.
 */
function Town({ visitorName, children }: TownProps) {
    const still = useReducedMotion();
    const page = useRef<HTMLDivElement>(null);
    const stage = useRef<HTMLDivElement>(null);
    const canvas = useRef<HTMLCanvasElement>(null);
    const engine = useRef<TownEngine | null>(null);
    const position = useRef(0);

    const [ready, setReady] = useState(false);
    const [slot, setSlot] = useState(0);
    const [line, setLine] = useState(IDLE_LINE);
    const [placedCount, setPlacedCount] = useState(0);

    const showFrame = useCallback(({ camera, hour }: TownFrame) => {
        const root = stage.current;
        if (!root) return;
        paintSky(root, hour);
        const at = position.current;
        root.querySelectorAll<HTMLElement>("[data-tag]").forEach((tag, i) => {
            const { stop, spot } = TAGS[i];
            const near = clamp(1 - (Math.abs(at - stop) - 0.2) * 6);
            tag.style.opacity = near.toFixed(2);
            if (near === 0) return;
            const [x, y] = toScreen(camera, spot);
            tag.style.transform = `translate3d(${((x + 1) / 2) * root.clientWidth}px, ${((1 - y) / 2) * root.clientHeight}px, 0) translate(-50%, -100%)`;
        });
    }, []);

    const answer = useCallback((event: BuildEvent) => {
        if (event.kind === "protected") {
            setLine(PROTECTED_LINE);
            haptic("limit");
            return;
        }
        setPlacedCount(event.count);
        setLine(event.kind === "placed" ? placedLine(event.count) : BROKEN_LINE);
        haptic("tick");
    }, []);

    // Follow the page: which stop it is at, and whether the town can be seen at all.
    useEffect(() => {
        const root = page.current;
        if (!root) return;
        let stops: number[] = [];
        let queued = 0;

        const follow = () => {
            queued = 0;
            const at = tourPosition(window.scrollY, stops);
            position.current = at;
            const view = canvas.current;
            const tall = view ? view.clientWidth / Math.max(1, view.clientHeight) < 0.85 : false;
            const shot = shotAt(at, tall, still);
            if (engine.current) engine.current.lookAt(shot, { house: houseProgress(at, still), atPlot: isAtPlot(at) });
            // Without the town the day still passes behind the text.
            else if (stage.current) paintSky(stage.current, shot.hour);

            const mark = stage.current?.querySelector<HTMLElement>('[data-slot="wordmark"]');
            if (mark) {
                mark.style.transform = `translate3d(0, ${(-at * 46).toFixed(2)}svh, 0)`;
                mark.style.visibility = at > 1 ? "hidden" : "visible";
            }
        };
        const queue = () => {
            queued ||= requestAnimationFrame(follow);
        };
        const measure = () => {
            const top = root.getBoundingClientRect().top + window.scrollY;
            stops = SHOT_NAMES.map((name) => {
                const section = root.querySelector<HTMLElement>(`[data-shot="${name}"]`);
                if (!section) return 0;
                const box = section.getBoundingClientRect();
                return name === "hero" ? top : box.top + window.scrollY + box.height / 2 - window.innerHeight / 2;
            });
            engine.current?.resize();
            queue();
        };

        measure();
        const sizes = new ResizeObserver(measure);
        sizes.observe(root);
        window.addEventListener("resize", measure);
        window.addEventListener("scroll", queue, { passive: true });
        return () => {
            sizes.disconnect();
            window.removeEventListener("resize", measure);
            window.removeEventListener("scroll", queue);
            cancelAnimationFrame(queued);
        };
    }, [still, ready]);

    // Load the engine after the page is up, so the text and buttons never wait for it.
    useEffect(() => {
        const abort = new AbortController();
        Promise.all([import("@/components/features/landing-page/lib/town-engine.ts"), loadAtlas(), planInWorker(abort.signal)])
            .then(([{ TownEngine }, atlas, data]) => {
                if (abort.signal.aborted || !canvas.current) return;
                engine.current = new TownEngine({ canvas: canvas.current, atlas, data, still, onFrame: showFrame, onBuild: answer });
                const kept = engine.current.placedCount;
                setPlacedCount(kept);
                if (kept > 0) setLine(returningLine(kept));
                setReady(true);
            })
            // Without WebGL2 the sky, the name and all the text are still there.
            .catch((error: unknown) => console.warn("The block town could not start", error));
        return () => {
            abort.abort();
            engine.current?.dispose();
            engine.current = null;
            setReady(false);
        };
    }, [still, showFrame, answer]);

    // Run only while some of the town is on screen.
    useEffect(() => {
        const windows = page.current?.querySelectorAll("[data-town-window]");
        if (!ready || !windows) return;
        const visible = new Set<Element>();
        const watch = new IntersectionObserver((entries) => {
            for (const { target, isIntersecting } of entries) {
                if (isIntersecting) visible.add(target);
                else visible.delete(target);
            }
            if (visible.size > 0) engine.current?.start();
            else engine.current?.stop();
        });
        windows.forEach((element) => watch.observe(element));
        return () => watch.disconnect();
    }, [ready]);

    const screenPoint = (event: React.MouseEvent): [number, number] => {
        const box = event.currentTarget.getBoundingClientRect();
        return [((event.clientX - box.left) / box.width) * 2 - 1, 1 - ((event.clientY - box.top) / box.height) * 2];
    };

    const controls = useMemo(
        () => ({ slot, pickSlot: setSlot, line, placedCount, ready, placeAnywhere: (from: number) => engine.current?.buildAnywhere(HOTBAR[from].block) }),
        [slot, line, placedCount, ready],
    );

    return (
        <TownContext value={controls}>
            <div ref={page} data-slot="town" className="relative -mt-(--navbar-height)">
                <div ref={stage} className="sticky top-0 h-lvh overflow-hidden bg-[#1a1740]">
                    <TownSky />
                    <Wordmark />
                    <canvas
                        ref={canvas}
                        aria-hidden
                        className={cn("absolute inset-0 size-full cursor-crosshair opacity-0 transition-opacity duration-500", ready && "opacity-100")}
                        onPointerMove={(event) => event.pointerType === "mouse" && engine.current?.point(screenPoint(event))}
                        onPointerLeave={() => engine.current?.point(null)}
                        onClick={(event) => engine.current?.build(screenPoint(event), HOTBAR[slot].block)}
                        onContextMenu={(event) => {
                            event.preventDefault();
                            engine.current?.remove(screenPoint(event));
                        }}
                    />
                    <div aria-hidden className="pointer-events-none absolute inset-0">
                        {TAGS.map(({ text }) => (
                            <span
                                key={text}
                                data-tag
                                className="absolute top-0 left-0 bg-black/45 px-1.5 pt-0.5 pb-1 font-minecraft-seven text-[11px] whitespace-nowrap text-white opacity-0 md:px-2 md:text-[15px]"
                            >
                                {text === "you" ? (visitorName ?? text) : text}
                            </span>
                        ))}
                    </div>
                </div>
                <div className="pointer-events-none relative -mt-[100lvh]">{children}</div>
            </div>
        </TownContext>
    );
}

export { Town };
