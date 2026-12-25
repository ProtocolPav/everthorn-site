import { WarningIcon } from "@phosphor-icons/react";

import { cn } from "@/lib/utils.ts";
import { BulletList, Chapter, Text, Topic } from "../parts";

const LEVELS = [
    {
        name: "Light",
        color: "text-slate-600 dark:text-slate-300",
        summary: "Annoying behaviour",
        examples: "Spamming chat, petty arguments, ignoring chat rules, minor trolling, or being uncooperative with staff.",
    },
    {
        name: "Medium",
        color: "text-amber-700 dark:text-amber-400",
        summary: "Harm to a person",
        examples: "Killing without consent, breaking builds, stealing, harassment, scamming, or ignoring a direct warning from staff.",
    },
    {
        name: "RED",
        color: "text-red-700 dark:text-red-400",
        summary: "Harm to the community",
        examples: "Large-scale griefing, mass killing, disrupting events, hacking or exploiting, or extreme harassment.",
    },
];

const PUNISHMENTS = ["Mute", "Fine", "Event ban", "Temporary ban", "Permanent ban"];

/** How many warnings it takes, drawn as that many signs. */
function Threshold({ reds, warnings }: { reds: string; warnings: number }) {
    return (
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
            <dt className="w-44 text-base">{reds}</dt>
            <dd className="flex items-center gap-1.5">
                {Array.from({ length: warnings }, (_, i) => (
                    <WarningIcon key={i} aria-hidden weight="fill" className="size-6 text-amber-700 dark:text-amber-400" />
                ))}
                <span className="ml-2 text-base text-foreground/75">{warnings} warnings</span>
            </dd>
        </div>
    );
}

export function Warnings() {
    return (
        <Chapter
            id="warnings"
            intro="Once is a mistake, twice is intentional, three times is disrespect. After three active warnings, there's usually a punishment."
        >
            <Topic id="warning-levels" title="Three kinds of warning">
                <dl className="mt-4 grid gap-6">
                    {LEVELS.map(({ name, color, summary, examples }) => (
                        <div key={name} className="grid gap-x-6 gap-y-1 sm:grid-cols-[7.5rem_minmax(0,1fr)]">
                            <dt className={cn("flex items-center gap-2 self-start text-lg font-bold", color)}>
                                <WarningIcon aria-hidden weight="fill" className="size-5" />
                                {name}
                            </dt>
                            <dd>
                                <Text>
                                    <strong>{summary}.</strong> {examples}
                                </Text>
                            </dd>
                        </div>
                    ))}
                </dl>
                <Text className="mt-5 text-sm md:text-sm">These are examples, not the full list.</Text>
            </Topic>

            <Topic id="how-warnings-add-up" title="How they add up">
                <BulletList>
                    <li>
                        Only your <strong>three most recent</strong> warnings count. Older ones expire as new ones come in.
                    </li>
                    <li>
                        <strong>RED warnings never expire</strong>, and are always taken into account.
                    </li>
                    <li>Timing matters. Three warnings in a week are treated more harshly than three over four months.</li>
                </BulletList>
                <h4 className="mt-7 mb-3 text-[17px] font-bold tracking-normal md:text-[17px]">What it takes to be punished</h4>
                <dl className="grid gap-3">
                    <Threshold reds="With no REDs" warnings={3} />
                    <Threshold reds="With one RED" warnings={2} />
                </dl>
            </Topic>

            <Topic id="punishments" title="What can happen">
                <ul className="mt-3 flex flex-wrap gap-2">
                    {PUNISHMENTS.map((punishment) => (
                        <li key={punishment} className="rounded-md bg-foreground/8 px-3 py-1.5 text-base last:bg-red-500/15 last:text-red-700 dark:last:text-red-300">
                            {punishment}
                        </li>
                    ))}
                </ul>
                <Text className="mt-5">
                    Community Managers decide, based on the context, the situation and what you meant to do. They can act right away, however many warnings you have. To calm
                    things down, they may also mute or suspend someone for 24 hours without a warning first.
                </Text>
            </Topic>
        </Chapter>
    );
}
