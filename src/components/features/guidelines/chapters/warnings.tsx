import { GavelIcon, StackIcon, WarningCircleIcon, WarningIcon, WarningOctagonIcon } from "@phosphor-icons/react";

import { Chapter, Chip, Chips, No, Topic } from "../parts";

export function Warnings() {
    return (
        <Chapter
            id="warnings"
            lead={
                <>
                    <strong>Three active warnings</strong> usually mean a punishment.
                </>
            }
        >
            <Topic id="light-warning" title="Light" icon={WarningCircleIcon} className="[--tone:var(--color-slate-600)] dark:[--tone:var(--color-slate-300)]">
                <p>
                    <strong>Annoying people.</strong> Spam, petty arguments, ignoring chat rules, minor trolling, being uncooperative with staff.
                </p>
            </Topic>
            <Topic id="medium-warning" title="Medium" icon={WarningIcon}>
                <p>
                    <strong>Harming someone.</strong> Killing without consent, breaking builds, stealing, scamming, harassment, ignoring a staff warning.
                </p>
            </Topic>
            <Topic id="red-warning" title="RED" icon={WarningOctagonIcon} kind="no">
                <p>
                    <strong>Harming the community.</strong> Large-scale griefing, mass killing, hacking, exploits, disrupting events, extreme harassment. <No>Never expires.</No>
                </p>
            </Topic>
            <Topic id="how-warnings-add-up" title="How they add up" icon={StackIcon}>
                <p>
                    Your <strong>three most recent</strong> count. With one <No>RED</No>, it only takes <strong>two</strong>. The faster you collect them, the harsher it gets.
                </p>
            </Topic>
            <Topic id="punishments" title="Punishments" icon={GavelIcon}>
                <Chips>
                    <Chip>Mute</Chip>
                    <Chip>Fine</Chip>
                    <Chip>Event ban</Chip>
                    <Chip>Temporary ban</Chip>
                    <Chip className="bg-red-500/15 text-red-700 dark:text-red-300">Permanent ban</Chip>
                </Chips>
                <p>
                    Community Managers decide, and <strong>can act right away</strong> without a warning first.
                </p>
            </Topic>
        </Chapter>
    );
}
