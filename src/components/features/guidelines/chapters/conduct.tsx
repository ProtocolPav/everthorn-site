import { ChatsCircleIcon, DiscordLogoIcon, EyeSlashIcon, FireIcon, ScalesIcon, SwordIcon, UserIcon } from "@phosphor-icons/react";

import { Chapter, ItemSlot, No, Topic, TopicGroup } from "../parts";

export function Conduct() {
    return (
        <Chapter id="conduct" lead="Our community is built on trust. Respect people, and respect what they've built.">
            <TopicGroup id="conduct-in-game" label="In game" mark={<ItemSlot item="grass_block" />}>
                <Topic id="griefing" title="Griefing" icon={FireIcon} kind="no">
                    <p>
                        <No>Zero tolerance</No> for griefing, stealing or abusing exploits.
                    </p>
                </Topic>
                <Topic id="killing" title="Killing" icon={SwordIcon} kind="no">
                    <p>
                        <No>Never</No> without the other player's <strong>consent</strong>. It's only a fight if you both agree to it.
                    </p>
                </Topic>
            </TopicGroup>
            <TopicGroup
                id="conduct-discord"
                label="Discord and chat"
                mark={
                    <ItemSlot className="bg-[#5865f2] dark:bg-[#5865f2]">
                        <DiscordLogoIcon weight="fill" className="size-7 text-white" />
                    </ItemSlot>
                }
            >
                <Topic id="arguments" title="Arguments" icon={ChatsCircleIcon}>
                    <p>
                        Take them to <strong>DMs</strong>, so chat stays a nice place for everyone else.
                    </p>
                </Topic>
                <Topic id="big-topics" title="Big topics" icon={ScalesIcon}>
                    <p>
                        Politics, religion and the like can be sensitive. You're welcome to talk about them, just <strong>keep it kind</strong> and don't treat anyone differently for what they believe.
                    </p>
                </Topic>
                <Topic id="nsfw" title="NSFW" icon={EyeSlashIcon} kind="no">
                    <p>
                        <No>Not allowed.</No> Community Managers decide what counts.
                    </p>
                </Topic>
                <Topic id="one-account" title="Alt accounts" icon={UserIcon} kind="no">
                    <p>
                        <No>Not allowed.</No> We're happy with just one of you!
                    </p>
                </Topic>
            </TopicGroup>
        </Chapter>
    );
}
