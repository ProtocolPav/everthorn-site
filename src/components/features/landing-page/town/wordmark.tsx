import { PASTELS } from "@/components/features/landing-page/config/town-tiles.ts";

const NAME = "Everthorn";

/**
 * The name of the place, one word on one line at every size, standing behind
 * the town. Each letter carries the gradient on to the next one, and drops in
 * like a placed block. The animation is plain CSS, so it runs before any
 * script loads.
 */
function Wordmark() {
    return (
        <h1
            data-slot="wordmark"
            aria-label={NAME}
            className="absolute inset-x-0 top-[calc(var(--navbar-height)+3.5svh)] text-center font-minecraft-ten text-[17.6vw] leading-[0.86] font-normal tracking-normal whitespace-nowrap select-none wide:top-[calc(var(--navbar-height)+2.2svh)] wide:text-[min(15.2vw,33svh)]"
        >
            {[...NAME].map((letter, i) => (
                <span
                    key={i}
                    aria-hidden
                    className="inline-block animate-[land_0.75s_cubic-bezier(0.3,0,0.2,1)_backwards] bg-clip-text text-transparent [filter:drop-shadow(0_0.035em_0_rgba(38,22,72,0.55))] motion-reduce:animate-none"
                    style={{
                        animationDelay: `${i * 55}ms`,
                        backgroundImage: `linear-gradient(100deg, ${PASTELS[i % PASTELS.length]}, ${PASTELS[(i + 1) % PASTELS.length]})`,
                    }}
                >
                    {letter}
                </span>
            ))}
        </h1>
    );
}

export { Wordmark };
