import { JumpLink } from "../jump-link";
import { Chapter, Text, TEXT_LINK, Topic } from "../parts";

export function Conduct() {
    return (
        <Chapter id="conduct" intro="Our community is built on trust and mutual respect. Respect people, respect what they've built, and be a good Minecraftian.">
            <Topic id="in-game" title="In the world">
                <Text>
                    <strong>Griefing, stealing and abusing exploits are never okay.</strong> Killing another player is only fine when they've agreed to it.
                </Text>
                <Text className="mt-3">
                    Breaking these rules leads to <JumpLink to="warnings" className={TEXT_LINK}>a warning, or worse</JumpLink>.
                </Text>
            </Topic>

            <Topic id="discord" title="On Discord">
                <Text>
                    <strong>Keep it friendly.</strong> If something turns into an argument, take it to DMs so chat stays a nice place for everyone else.
                </Text>
                <Text className="mt-3">
                    <strong>Big topics are welcome.</strong> You can talk about politics, religion and the like. Respect other people's opinions, keep a level head, and
                    don't let a discussion become an argument.
                </Text>
                <Text className="mt-3">
                    <strong>Nothing NSFW.</strong> Community Managers have the final say on what counts.
                </Text>
            </Topic>

            <Topic id="one-account" title="One account each">
                <Text>Alt accounts aren't allowed. We're happy with just one of you!</Text>
            </Topic>
        </Chapter>
    );
}
