import { planGarden, type ClearArea, type Vine } from "./garden-plan";
import { drawSprite, mixColors, toCss, type Palette, type Rgb, type Sprite } from "./pixel-art";

/** Everthorn's rainbow (`--rainbow`), for the petals. */
const RAINBOW: readonly Rgb[] = [
    [236, 212, 255],
    [255, 217, 196],
    [255, 249, 212],
    [212, 255, 212],
    [212, 244, 255],
    [212, 220, 255],
    [228, 212, 255],
    [255, 212, 235],
];

const COLORS = {
    front: { stem: "#2f7048", light: "#4c9a66", thorn: "#a9c79f" },
    back: { stem: "#1b3f2c", light: "#27573c", thorn: "#54775a" },
    grass: { dark: "#1d4630", light: "#2f7048" },
    firefly: "#ffe9a0",
};
/** What vines at the back fade towards. */
const DISTANCE: Rgb = [5, 5, 5];

/** b, the inside of the petals; c, the middle; g, the green of a bud. */
const BUD: Sprite = [".g.", "gag"];
const HALF_OPEN: Sprite = [".a.", "aba", ".a."];
const OPEN: Sprite = [".aaa.", "aabba", "abcba", "abbaa", ".aaa."];
const BIG_OPEN: Sprite = ["..aaa..", ".aabaa.", "aabbbaa", "abbcbba", "aabbbaa", ".aabaa.", "..aaa.."];

/** About 30 pictures a second: plenty for pixel art, and light on a battery. */
const FRAME_MS = 31;
/** Below this width the footer uses its phone layout, and below the second its stacked one (Tailwind's md and lg). */
const SMALL_WIDTH = 768;
const MEDIUM_WIDTH = 1024;

interface Petal {
    x: number;
    y: number;
    speedX: number;
    speedY: number;
    phase: number;
    color: string;
    life: number;
}

interface GardenOptions {
    footer: HTMLElement;
    canvas: HTMLCanvasElement;
    /** The empty strip under the text. Fireflies stay in it. */
    ground: HTMLElement;
    /** For people who prefer reduced motion: a grown garden that stands still. */
    isStill: boolean;
}

export interface Garden {
    /** Opens every flower, from left to right. */
    bloomAll: () => void;
    /** Plants the garden again, after the text it grows around has changed. */
    replant: () => void;
    destroy: () => void;
}

/**
 * The garden behind the footer. The whole footer is one small picture, and each of its pixels is a few screen pixels
 * wide. Elements with `data-keep-clear` are what the vines grow around: "text" keeps the words themselves clear, and
 * "box" the whole element.
 */
export function createGarden({ footer, canvas, ground, isStill }: GardenOptions): Garden {
    const ctx = canvas.getContext("2d")!;
    const listeners = new AbortController();

    let pixel = 1;
    let width = 0;
    let height = 0;
    let measured = { width: 0, height: 0 };
    let plan: ReturnType<typeof planGarden> = { vines: [], grass: [], fireflies: [], textBottom: 0 };
    let petals: Petal[] = [];
    let pointer: { x: number; y: number } | null = null;
    /** How far across the wave of `bloomAll` is, or null when there is none. */
    let wave: number | null = null;
    let startedAt: number | null = null;
    let isInView = false;
    let frame: number | null = null;
    let lastDraw = 0;

    function getPetalColor(x: number): Rgb {
        const position = (((((x / width) * 0.98) % 1) + 1) % 1) * RAINBOW.length;
        const index = Math.trunc(position);
        return mixColors(RAINBOW[index], RAINBOW[(index + 1) % RAINBOW.length], position - index);
    }

    function measureClearAreas(): ClearArea[] {
        const frameBox = footer.getBoundingClientRect();
        const areas: ClearArea[] = [];
        for (const element of footer.querySelectorAll<HTMLElement>("[data-keep-clear]")) {
            let boxes = [element.getBoundingClientRect()];
            if (element.dataset.keepClear === "text") {
                const range = document.createRange();
                range.selectNodeContents(element);
                boxes = [...range.getClientRects()];
            }
            for (const box of boxes) {
                if (box.width === 0) continue;
                areas.push({
                    left: (box.left - frameBox.left) / pixel,
                    right: (box.right - frameBox.left) / pixel,
                    bottom: (frameBox.bottom - box.bottom) / pixel,
                });
            }
        }
        return areas;
    }

    function replant() {
        measured = { width: footer.clientWidth, height: footer.clientHeight };
        const isSmall = measured.width < SMALL_WIDTH;
        const density = window.devicePixelRatio || 1;
        // Whole screen pixels, so every garden pixel is equally big
        pixel = isSmall ? 2 : measured.width < MEDIUM_WIDTH ? 3 : Math.round(3.5 * density) / density;
        width = Math.ceil(measured.width / pixel);
        height = Math.ceil(measured.height / pixel);
        canvas.width = width;
        canvas.height = height;
        canvas.style.width = `${width * pixel}px`;
        canvas.style.height = `${height * pixel}px`;

        plan = planGarden({ width, height, isSmall, clear: measureClearAreas() }, ground.clientHeight / pixel);
        petals = [];
        if (isStill || (startedAt !== null && frame === null)) draw(performance.now(), 0);
    }

    function dropPetals(x: number, y: number, count: number) {
        for (let i = 0; i < count && petals.length < 90; i++) {
            petals.push({
                x,
                y,
                speedX: (Math.random() - 0.5) * 0.02,
                speedY: 0.004 + Math.random() * 0.008,
                phase: Math.random() * 6,
                color: toCss(getPetalColor(x)),
                life: 1,
            });
        }
    }

    /** Where the stem is, `at` pixels above the ground. */
    function getStemX({ x, height: tall, curve, push }: Vine, at: number, time: number): number {
        const sway = Math.sin(at * curve.tightness + curve.start - (isStill ? 0 : time * 0.0011));
        return x + (curve.lean * at) / tall + sway * curve.width * Math.min(1, at / 14) + push * (at / tall) ** 2;
    }

    function drawDot(x: number, y: number, color: string) {
        ctx.fillStyle = color;
        ctx.fillRect(x, y, 1, 1);
    }

    function drawStem(vine: Vine, top: number, time: number) {
        const { stem, light, thorn } = vine.isFront ? COLORS.front : COLORS.back;
        let lastX: number | null = null;
        for (let at = 0; at <= top; at++) {
            const x = Math.round(getStemX(vine, at, time));
            const y = height - 1 - at;
            const from = Math.min(x, lastX ?? x);
            const to = Math.max(x, lastX ?? x);
            ctx.fillStyle = stem;
            ctx.fillRect(from, y, to - from + (at < vine.height * 0.72 ? 2 : 1), 1);
            drawDot(x, y, light);
            lastX = x;

            // Thorns and leaves take turns on both sides
            const side = Math.trunc(at / 6) % 2 ? 1 : -1;
            if (at > 4 && at % 6 === 3 && at < top - 2) {
                const edge = side > 0 ? x + 2 : x - 1;
                drawDot(edge, y, light);
                drawDot(edge + side, y - 1, thorn);
            }
            if (at > 6 && at % 12 === 7 && at < top - 3) {
                const edge = side < 0 ? x + 2 : x - 1;
                ctx.fillStyle = stem;
                ctx.fillRect(side < 0 ? edge : edge - 2, y, 3, 1);
                ctx.fillStyle = light;
                ctx.fillRect(side < 0 ? edge + 1 : edge - 2, y - 1, 2, 1);
            }
        }
    }

    function drawFlowers(vine: Vine, top: number, isGrown: boolean, time: number, elapsed: number) {
        const { stem, light } = vine.isFront ? COLORS.front : COLORS.back;
        for (const flower of vine.flowers) {
            if (flower.at > top + 0.5) continue;
            const x = Math.round(getStemX(vine, flower.at, time)) + flower.side * 3;
            const y = height - 1 - flower.at;

            const isNearPointer = pointer !== null && Math.hypot(x - pointer.x, y - pointer.y) < 15;
            const isInWave = wave !== null && wave > x;
            if (flower.opensAlone && isGrown) flower.wait -= elapsed;
            if (isStill ? flower.opensAlone : isNearPointer || isInWave || (flower.opensAlone && flower.wait < 0)) flower.isOpening = true;

            const before = flower.bloom;
            if (flower.isOpening) flower.bloom = isStill ? 1 : Math.min(1, before + elapsed / 420);
            // Higher flowers keep their petals, or those would drift across the text
            if (!isStill && before < 0.6 && flower.bloom >= 0.6 && flower.at < plan.textBottom - 4) dropPetals(x, y, 2);

            const petal = getPetalColor(x);
            const palette: Palette = {
                g: light,
                a: toCss(vine.isFront ? petal : mixColors(petal, DISTANCE, 0.34)),
                b: toCss(mixColors(petal, [150, 60, 110], vine.isFront ? 0.38 : 0.6)),
                c: "#ffe08a",
            };
            if (flower.side !== 0) drawDot(x - flower.side * 2, y, stem);
            const full = flower.isBig && flower.bloom >= 0.85 ? BIG_OPEN : OPEN;
            const sprite = flower.bloom < 0.25 ? BUD : flower.bloom < 0.6 ? HALF_OPEN : full;
            drawSprite(ctx, sprite, x - (sprite[0].length >> 1), y - (sprite.length >> 1), palette);
        }
    }

    function drawVine(vine: Vine, time: number, elapsed: number, age: number) {
        const grown = isStill ? 1 : Math.max(0, Math.min(1, (age - vine.wait) / (700 + vine.height * 11)));
        const top = vine.height * (1 - (1 - grown) ** 2.2);
        if (top === 0) return;

        // A pushed vine swings back like a slow spring
        vine.pushSpeed = (vine.pushSpeed - vine.push * 0.00006 * elapsed) * Math.exp(-elapsed / 420);
        vine.push += vine.pushSpeed * elapsed;

        drawStem(vine, top, time);
        drawFlowers(vine, top, grown === 1, time, elapsed);
    }

    function drawGrass(time: number, age: number) {
        const grown = isStill ? 1 : Math.max(0, Math.min(1, (age - 200) / 900));
        plan.grass.forEach((blade, x) => {
            const tall = 1 + Math.round(blade.height * grown);
            ctx.fillStyle = x % 3 ? COLORS.grass.dark : COLORS.grass.light;
            ctx.fillRect(x, height - tall, 1, tall);
            if (!isStill && blade.height > 2 && grown === 1 && Math.sin(time / 900 + blade.phase + x * 0.05) > 0.3) {
                drawDot(x + 1, height - tall, COLORS.grass.light);
            }
        });
    }

    function drawPetals(time: number, elapsed: number) {
        for (const petal of petals) {
            petal.speedX += Math.sin(time / 600 + petal.phase) * 0.00002 * elapsed;
            if (petal.y < height - 2) {
                petal.x += petal.speedX * elapsed;
                petal.y += petal.speedY * elapsed;
            } else {
                petal.speedX = 0;
                petal.life -= elapsed / 2600;
            }
            ctx.globalAlpha = Math.max(0, Math.min(1, petal.life * 2));
            // It turns over as it falls: one pixel wide, then two
            const isFlat = Math.sin(time / 260 + petal.phase) > 0;
            ctx.fillStyle = petal.color;
            ctx.fillRect(Math.round(petal.x), Math.round(petal.y), isFlat ? 2 : 1, 1);
        }
        ctx.globalAlpha = 1;
        petals = petals.filter((petal) => petal.life > 0 && petal.x > -3 && petal.x < width + 3);
    }

    function drawFireflies(time: number, elapsed: number, age: number) {
        const ceiling = ground.clientHeight / pixel;
        ctx.fillStyle = COLORS.firefly;
        for (const firefly of plan.fireflies) {
            firefly.direction += (Math.random() - 0.5) * 0.012 * elapsed;
            firefly.x += Math.cos(firefly.direction) * 0.006 * elapsed;
            firefly.above -= Math.sin(firefly.direction) * 0.004 * elapsed;
            if (firefly.x < 2 || firefly.x > width - 2) firefly.direction = Math.PI - firefly.direction;
            if (firefly.above < 6 || firefly.above > ceiling - 3) firefly.direction = -firefly.direction;
            firefly.x = Math.max(1, Math.min(width - 2, firefly.x));
            firefly.above = Math.max(5, Math.min(ceiling - 2, firefly.above));

            const glow = Math.sin(time / 700 + firefly.phase) * Math.min(1, Math.max(0, (age - 1500) / 800));
            if (glow < 0.1) continue;
            const x = Math.round(firefly.x);
            const y = Math.round(height - firefly.above);
            ctx.globalAlpha = glow;
            ctx.fillRect(x, y, 1, 1);
            ctx.globalAlpha = glow * 0.22;
            ctx.fillRect(x - 1, y, 3, 1);
            ctx.fillRect(x, y - 1, 1, 3);
        }
        ctx.globalAlpha = 1;
    }

    function draw(time: number, elapsed: number) {
        ctx.clearRect(0, 0, width, height);
        if (startedAt === null && !isStill) return;
        const age = time - (startedAt ?? time);
        if (wave !== null) {
            wave += (elapsed * width) / 900;
            if (wave > width + 20) wave = null;
        }
        for (const isFront of [false, true]) {
            for (const vine of plan.vines) if (vine.isFront === isFront) drawVine(vine, time, elapsed, age);
        }
        drawGrass(time, age);
        if (isStill) return;
        drawPetals(time, elapsed);
        drawFireflies(time, elapsed, age);
    }

    function onFrame(time: number) {
        if (time - lastDraw > FRAME_MS) {
            draw(time, Math.min(60, time - lastDraw));
            lastDraw = time;
        }
        frame = requestAnimationFrame(onFrame);
    }

    /** Runs only while there is something to see. */
    function updateRunning() {
        const shouldRun = isInView && startedAt !== null && !isStill;
        if (shouldRun && frame === null) {
            lastDraw = performance.now();
            frame = requestAnimationFrame(onFrame);
        } else if (!shouldRun && frame !== null) {
            cancelAnimationFrame(frame);
            frame = null;
        }
    }

    function getPoint(e: PointerEvent) {
        const box = canvas.getBoundingClientRect();
        return { x: (e.clientX - box.left) / pixel, y: (e.clientY - box.top) / pixel };
    }

    /** Brushing past a vine pushes it along. */
    function onPointerMove(e: PointerEvent) {
        const point = getPoint(e);
        if (pointer) {
            const speed = Math.max(-9, Math.min(9, point.x - pointer.x));
            const above = height - point.y;
            for (const vine of plan.vines) {
                const isTouched = above < vine.height + 10 && Math.abs(getStemX(vine, Math.min(vine.height, above), performance.now()) - point.x) < 14;
                if (isTouched) vine.pushSpeed += speed * 0.0011;
            }
        }
        pointer = point;
    }

    /** A click or tap between the links is a gust of wind: the vines bend away and flowers lose petals. */
    function onPointerDown(e: PointerEvent) {
        if (e.target instanceof Element && e.target.closest("a, button")) return;
        const point = getPoint(e);
        pointer = point;
        for (const vine of plan.vines) {
            const distance = vine.x - point.x;
            vine.pushSpeed += Math.sign(distance || 1) * 0.05 * Math.max(0, 1 - Math.abs(distance) / 90);
            for (const flower of vine.flowers) {
                const x = getStemX(vine, flower.at, performance.now());
                const y = height - flower.at;
                if (Math.hypot(x - point.x, y - point.y) > 34) continue;
                flower.isOpening = true;
                if (flower.bloom > 0.8) dropPetals(x, y, 3);
            }
        }
    }

    function forgetFinger(e: PointerEvent) {
        if (e.pointerType !== "mouse") pointer = null;
    }

    if (!isStill) {
        const options = { signal: listeners.signal };
        footer.addEventListener("pointermove", onPointerMove, options);
        footer.addEventListener("pointerdown", onPointerDown, options);
        footer.addEventListener("pointerup", forgetFinger, options);
        footer.addEventListener("pointercancel", forgetFinger, options);
        footer.addEventListener("pointerleave", () => (pointer = null), options);
    }

    const sizeObserver = new ResizeObserver(() => {
        if (footer.clientWidth !== measured.width || footer.clientHeight !== measured.height) replant();
    });
    sizeObserver.observe(footer);

    // It starts growing once a good part of the footer can be seen
    const viewObserver = new IntersectionObserver(
        ([entry]) => {
            isInView = entry.isIntersecting;
            if (entry.intersectionRatio > 0.3) startedAt ??= performance.now();
            updateRunning();
        },
        { threshold: [0, 0.31] },
    );
    viewObserver.observe(footer);

    replant();
    void document.fonts.ready.then(() => {
        if (!listeners.signal.aborted) replant();
    });

    return {
        bloomAll: () => (wave ??= 0),
        replant,
        destroy: () => {
            listeners.abort();
            sizeObserver.disconnect();
            viewObserver.disconnect();
            if (frame !== null) cancelAnimationFrame(frame);
        },
    };
}
