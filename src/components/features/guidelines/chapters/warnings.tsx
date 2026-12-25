import { ChatCircleTextIcon, GavelIcon, StackIcon, WarningCircleIcon, WarningIcon, WarningOctagonIcon } from "@phosphor-icons/react";

import { cn } from "@/lib/utils.ts";
import { Chapter, Chip, Chips, ItemSlot, No, Topic } from "../parts";

/** The kinds of warnings, each with the icon and colour it has everywhere in this chapter. */
const LEVELS = {
    light: { icon: WarningCircleIcon, tone: "[--tone:var(--color-slate-600)] dark:[--tone:var(--color-slate-300)]" },
    medium: { icon: WarningIcon, tone: "[--tone:#7d5a00] dark:[--tone:#f5d04e]" },
    red: { icon: WarningOctagonIcon, tone: "[--tone:var(--color-red-700)] dark:[--tone:var(--color-red-400)]" },
};

/** Warnings that are enough for a punishment, side by side in their slots. */
function EnoughWarnings({ levels, children }: { levels: (keyof typeof LEVELS)[]; children: React.ReactNode }) {
    return (
        <li>
            <span className="mb-1.5 flex gap-1">
                {levels.map((level, index) => {
                    const { icon: LevelIcon, tone } = LEVELS[level];
                    return (
                        <ItemSlot key={index} className={cn(tone, "size-9 bg-foreground/8 sm:size-11 dark:bg-[#2c2c2c]")}>
                            <LevelIcon weight="duotone" className="size-6 text-(--tone) sm:size-7" />
                        </ItemSlot>
                    );
                })}
            </span>
            {children}
        </li>
    );
}

export function Warnings() {
    return (
        <Chapter id="warnings" lead="Once is a mistake, twice is intentional, three times is disrespect.">
            <Topic id="how-warnings-work" title="What happens" icon={ChatCircleTextIcon}>
                <p>
                    Everyone slips up. A Community Manager usually <strong>warns you first</strong>, explains what went wrong, and hears your side.
                </p>
            </Topic>
            <Topic id="light-warning" title="Light warning" icon={LEVELS.light.icon} className={LEVELS.light.tone}>
                <p>
                    <strong>When you annoy people.</strong> Spam, petty arguments, ignoring chat rules, minor trolling, or being difficult with staff.
                </p>
            </Topic>
            <Topic id="medium-warning" title="Medium warning" icon={LEVELS.medium.icon} className={LEVELS.medium.tone}>
                <p>
                    <strong>When you hurt someone.</strong> Killing without consent, breaking builds, stealing, scamming, harassment, or ignoring a staff warning.
                </p>
            </Topic>
            <Topic id="red-warning" title="RED warning" icon={LEVELS.red.icon} className={LEVELS.red.tone}>
                <p>
                    <strong>When you hurt the whole community.</strong> Large-scale griefing, mass killing, hacking, exploits, disrupting events, or extreme harassment. <No>Never expires.</No>
                </p>
            </Topic>
            <Topic id="how-warnings-add-up" title="How they add up" icon={StackIcon}>
                <p>This many usually means a punishment:</p>
                <ul className="flex flex-wrap gap-x-6 gap-y-3 sm:gap-x-8">
                    <EnoughWarnings levels={["light", "medium", "medium"]}>
                        <strong>Any three</strong>
                    </EnoughWarnings>
                    <EnoughWarnings levels={["red", "light"]}>
                        <strong>Two</strong>, if one is <No>RED</No>
                    </EnoughWarnings>
                </ul>
                <p>
                    Only your <strong>three newest</strong> count, plus any RED ones. Getting them quickly makes it worse.
                </p>
            </Topic>
            <Topic id="punishments" title="Punishments" icon={GavelIcon}>
                <p>
                    Community Managers decide, and <strong>what you meant to do</strong> matters. If it's serious or heated, they can act without a warning first.
                </p>
                <Chips>
                    <Chip>Mute</Chip>
                    <Chip>Fine</Chip>
                    <Chip>Event ban</Chip>
                    <Chip>Temporary ban</Chip>
                    <Chip className="bg-red-500/15 text-red-700 dark:text-red-300">Permanent ban</Chip>
                </Chips>
            </Topic>
        </Chapter>
    );
}
