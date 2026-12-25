import { TextLink } from "./parts";

/** The Athenaeum on its hill, and what this page is for. */
export function GuidelinesHero() {
    return (
        <header data-slot="guidelines-hero" className="under-navbar relative isolate flex min-h-[min(44rem,82dvh)] items-end overflow-hidden">
            <img
                src="/guidelines/athenaeum.webp"
                alt=""
                fetchPriority="high"
                className="absolute inset-0 -z-20 size-full object-cover object-[52%_100%]"
            />
            {/* Dark behind the words in both themes, then into the page */}
            <div className="absolute inset-0 -z-10 bg-linear-to-t from-black/85 via-black/35 via-45% to-black/10" />
            <div className="absolute inset-x-0 bottom-0 -z-10 h-28 bg-linear-to-t from-background to-transparent" />

            <div className="mx-auto w-full max-w-[1184px] px-[clamp(16px,3vw,32px)] pt-48 pb-16 text-white md:pb-20">
                <h1 className="font-minecraft-ten text-[clamp(2.375rem,1.2rem+5vw,5rem)] leading-[1.02] tracking-normal text-balance">Life on Everthorn</h1>
                <p className="mt-4 max-w-[46ch] text-lg leading-relaxed text-white/90 md:text-xl">
                    Our guidelines: how to join in, how we treat each other and the world, and what there is to do once you're here.
                </p>
                <p className="mt-3 text-base text-white/90">
                    Want the reasons behind the rules?{" "}
                    <TextLink to="/guidelines/explained" className="text-white decoration-white/50 hover:decoration-white">
                        Read the guidelines, explained
                    </TextLink>
                </p>
                <p className="mt-5 text-sm text-white/75">
                    Pictured:{" "}
                    <TextLink to="/wiki/$slug" params={{ slug: "the_athenaeum" }} className="text-white decoration-white/50 hover:decoration-white">
                        The Athenaeum
                    </TextLink>
                </p>
            </div>
        </header>
    );
}
