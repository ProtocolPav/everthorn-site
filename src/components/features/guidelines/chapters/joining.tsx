import { Chapter, CopyChip, Step, Steps, Text, TextLink } from "../parts";

export function Joining() {
    return (
        <Chapter
            id="joining"
            intro={
                <>
                    Once you've been accepted, this gets you into the world. Not a member yet? <TextLink to="/apply">Apply to join</TextLink> first.
                </>
            }
        >
            <Steps>
                <Step title="Add your gamertag">
                    On Discord, run <CopyChip value="/profile view" label="Command" />, click <strong>Edit Profile</strong> and enter your Xbox gamertag.
                </Step>
                <Step title="Ask to be whitelisted">Ping a Community Manager on Discord. They'll add you to the whitelist.</Step>
                <Step title="Befriend the server">
                    Add <CopyChip value="PlayEverthorn" label="Gamertag" /> as a friend on Xbox, and wait for your request to be accepted.
                </Step>
                <Step title="Join from your friends">Open Minecraft and go to the Friends tab, in the top right. Everthorn is in the list.</Step>
            </Steps>
            <Text>
                <strong>Playing on PC?</strong> You can also connect with our address, <CopyChip value="play.everthorn.net" label="Server address" />
            </Text>
        </Chapter>
    );
}
