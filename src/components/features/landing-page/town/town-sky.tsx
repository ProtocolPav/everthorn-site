import { SKIES } from "@/components/features/landing-page/config/town-sky.ts";
import { clamp, mix } from "@/components/features/landing-page/lib/town-math.ts";

/** Square stars, spread evenly but not in rows. */
const STARS = Array.from({ length: 90 }, (_, i) => {
    const x = (i * 61.803) % 100;
    const y = (i * 37.71 + (i % 7) * 5.3) % 64;
    return `${x.toFixed(1)}vw ${y.toFixed(1)}vh 0 ${i % 9 === 0 ? 1 : 0}px rgba(255,255,255,${0.35 + (i % 5) * 0.14})`;
}).join(",");

/** How visible each sky is at an hour: they overlap, so one always covers the page. */
const SKY_AT = {
    day: (hour: number) => clamp(1 - Math.abs(hour - 1) * 1.15),
    sunset: (hour: number) => clamp(1 - Math.abs(hour - 2) * 1.15),
    night: (hour: number) => clamp(1.25 - Math.abs(hour - 3.05) * 1.3),
};

/** The sun rises on the left, peaks at midday and sets on the right; the moon does the same at night. */
function sunAt(hour: number): string {
    const day = hour > 3.4 ? hour - 4 : hour;
    return `translate3d(${mix(15, 92, clamp((day + 0.6) / 3))}vw, ${8 + ((day - 1) * 0.98) ** 2 * 46}vh, 0)`;
}

function moonAt(hour: number): string {
    return `translate3d(${mix(58, 92, clamp((hour - 2) / 2))}vw, ${11 + ((hour - 3) * 1.1) ** 2 * 70}vh, 0)`;
}

/** Moves the sky's layers to an hour. Only opacity and transform change, so it stays cheap while scrolling. */
export function paintSky(root: HTMLElement, hour: number) {
    for (const name of ["day", "sunset", "night"] as const) {
        const layer = root.querySelector<HTMLElement>(`[data-sky="${name}"]`);
        if (layer) layer.style.opacity = SKY_AT[name](hour).toFixed(3);
    }
    const stars = root.querySelector<HTMLElement>('[data-sky="stars"]');
    if (stars) stars.style.opacity = SKY_AT.night(hour).toFixed(3);

    const sun = root.querySelector<HTMLElement>('[data-sky="sun"]');
    if (sun) sun.style.transform = sunAt(hour);
    const moon = root.querySelector<HTMLElement>('[data-sky="moon"]');
    if (moon) moon.style.transform = moonAt(hour);
}

/** The sky behind the town: one gradient per time of day, a square sun, a square moon and stars. */
function TownSky() {
    return (
        <div data-slot="town-sky" aria-hidden className="absolute inset-0 overflow-hidden">
            <div className="absolute inset-0" style={{ background: SKIES.dawn }} />
            <div data-sky="day" className="absolute inset-0 opacity-0" style={{ background: SKIES.day }} />
            <div data-sky="sunset" className="absolute inset-0 opacity-0" style={{ background: SKIES.sunset }} />
            <div data-sky="night" className="absolute inset-0 opacity-0" style={{ background: SKIES.night }} />
            <div data-sky="stars" className="absolute top-0 left-0 size-[2px] opacity-0" style={{ boxShadow: STARS }} />
            <div data-sky="sun" style={{ transform: sunAt(0) }} className="absolute top-0 left-0 size-14 -translate-x-full bg-[#fff6cf] shadow-[0_0_0_10px_rgba(255,240,190,0.28),0_0_90px_40px_rgba(255,214,150,0.4)] md:size-20" />
            <div data-sky="moon" style={{ transform: moonAt(0) }} className="absolute top-0 left-0 size-12 -translate-x-full bg-[#e8ecff] shadow-[inset_-10px_-6px_0_#c3cbee,0_0_70px_22px_rgba(170,184,255,0.25)] md:size-16" />
        </div>
    );
}

export { TownSky };
