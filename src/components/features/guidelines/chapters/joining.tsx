import { Chapter, CopyChip, Steps, TextLink, Topic } from "../parts";

export function Joining() {
    return (
        <Chapter
            id="joining"
            lead={
                <>
                    For when you've been accepted. Not there yet? <TextLink to="/apply">Apply to join</TextLink>
                </>
            }
        >
            <Steps>
                <Topic id="gamertag" step={1} title="Add your gamertag">
                    <p>
                        Run <CopyChip value="/profile view" label="Command" /> on Discord, click <strong>Edit Profile</strong> and enter your Xbox gamertag.
                    </p>
                </Topic>
                <Topic id="whitelist" step={2} title="Get whitelisted">
                    <p>
                        Ping a <strong>Community Manager</strong> on Discord, and they'll add you.
                    </p>
                </Topic>
                <Topic id="befriend" step={3} title="Add the server">
                    <p>
                        Add <CopyChip value="PlayEverthorn" label="Gamertag" /> as a friend on Xbox, and wait to be accepted.
                    </p>
                    <p>
                        On PC, you can also add <CopyChip value="play.everthorn.net" label="Server address" /> as a server.
                    </p>
                </Topic>
                <Topic id="connect" step={4} title="Join">
                    <p>
                        Hop in from Minecraft's <strong>Friends</strong> tab, in the top right. <strong>Enjoy!</strong>
                    </p>
                </Topic>
            </Steps>
        </Chapter>
    );
}
