import { JumpLink } from "../jump-link";
import { ItemSlot, SCROLL_ROOM } from "../parts";

/** The rules nobody can say they missed. Each leads to where it's explained. */
const RULES = [
    { item: "tnt", id: "griefing", rule: "No griefing", detail: "No stealing or exploits either." },
    { item: "iron_sword", id: "killing", rule: "No killing without consent", detail: "It's only a fight if you both agree to it." },
    { item: "poppy", id: "arguments", rule: "Arguments go to DMs", detail: "Chat stays friendly for everyone." },
    { item: "writable_book", id: "apply", rule: "Every build is a project", detail: "Apply before you start building." },
    { item: "dirt_path", id: "roads", rule: "Every project must have a road", detail: "A simple dirt path will do." },
    { item: "redstone", id: "farms", rule: "Farms must be decorated", detail: "And some aren't allowed at all." },
];

export function Essentials() {
    return (
        <section id="essentials" tabIndex={-1} aria-labelledby="essentials-title" data-slot="essentials" className={`${SCROLL_ROOM} pb-12 md:pb-16`}>
            <h2 id="essentials-title" className="font-minecraft-ten text-[28px] leading-[1.1] tracking-normal text-balance md:text-[40px]">
                Too long, didn't read?
            </h2>
            <p className="mt-3 text-lg leading-snug text-foreground/80 md:text-xl">We get it. Stick to these six and we'll get along just fine.</p>
            <ul className="mt-7 grid gap-x-8 gap-y-5 sm:grid-cols-2 md:gap-y-7">
                {RULES.map(({ item, id, rule, detail }) => (
                    <li key={id}>
                        <JumpLink
                            to={id}
                            className="group/rule flex items-center gap-4 rounded-lg outline-none transition-[scale] duration-150 active:scale-98 focus-visible:ring-2 focus-visible:ring-foreground/70 focus-visible:ring-offset-4 focus-visible:ring-offset-background"
                        >
                            <ItemSlot item={item} className="size-14 [&_img]:size-9" />
                            <span>
                                <span className="block text-lg leading-snug font-bold decoration-foreground/40 decoration-1 underline-offset-4 group-hover/rule:underline md:text-xl">
                                    {rule}
                                </span>
                                <span className="block text-base leading-snug text-foreground/75">{detail}</span>
                            </span>
                        </JumpLink>
                    </li>
                ))}
            </ul>
        </section>
    );
}
