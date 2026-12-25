import { JumpLink } from "../jump-link";
import { Chapter, ItemSlot } from "../parts";

/** The rules nobody can say they missed. Each leads to where it's explained. */
const RULES = [
    { item: "iron_sword", id: "in-game", rule: "Never kill someone without their consent." },
    { item: "poppy", id: "discord", rule: "Keep chat friendly. Arguments go to DMs." },
    { item: "writable_book", id: "projects", rule: "Register every build as a project." },
    { item: "dirt_path", id: "roads", rule: "Connect every project to a road." },
    { item: "hopper", id: "farms", rule: "Decorate your farms, and check which ones aren't allowed." },
    { item: "name_tag", id: "one-account", rule: "One account per person. No alts." },
];

const RULE_LINK =
    "group/rule flex items-center gap-4 rounded-lg outline-none transition-[scale] duration-150 active:scale-98 focus-visible:ring-2 focus-visible:ring-foreground/70 focus-visible:ring-offset-4 focus-visible:ring-offset-background";
const RULE_TEXT = "decoration-foreground/40 decoration-1 underline-offset-4 group-hover/rule:underline";

export function Essentials() {
    return (
        <Chapter id="essentials" intro="Read the whole page once, it's worth it. But if you only remember seven things, make it these.">
            <ul className="grid gap-x-10 gap-y-7 sm:grid-cols-2">
                <li className="sm:col-span-2">
                    <JumpLink to="in-game" className={RULE_LINK}>
                        <ItemSlot item="tnt" className="size-18 [&_img]:size-12" />
                        <span className="text-balance">
                            <span className={`${RULE_TEXT} block text-xl leading-snug font-bold md:text-2xl`}>No griefing, no stealing, no exploits.</span>
                            <span className="mt-1 block text-base text-red-700 dark:text-red-300">We have zero tolerance for this one.</span>
                        </span>
                    </JumpLink>
                </li>
                {RULES.map(({ item, id, rule }) => (
                    <li key={id}>
                        <JumpLink to={id} className={RULE_LINK}>
                            <ItemSlot item={item} />
                            <span className={`${RULE_TEXT} text-[17px] leading-snug`}>{rule}</span>
                        </JumpLink>
                    </li>
                ))}
            </ul>
        </Chapter>
    );
}
