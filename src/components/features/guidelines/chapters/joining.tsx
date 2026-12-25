import { GameControllerIcon, IdentificationCardIcon, ListPlusIcon, UserPlusIcon } from "@phosphor-icons/react";

import { Chapter, CopyChip, TextLink, Topic } from "../parts";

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
            <Topic id="gamertag" step={1} title="Add your gamertag" icon={IdentificationCardIcon}>
                <p>
                    Run <CopyChip value="/profile view" label="Command" /> on Discord, click <strong>Edit Profile</strong> and enter your Xbox gamertag.
                </p>
            </Topic>
            <Topic id="whitelist" step={2} title="Get whitelisted" icon={ListPlusIcon}>
                <p>
                    Ping a <strong>Community Manager</strong> on Discord, and they'll add you.
                </p>
            </Topic>
            <Topic id="befriend" step={3} title="Add the server" icon={UserPlusIcon}>
                <p>
                    Add <CopyChip value="PlayEverthorn" label="Gamertag" /> as a friend on Xbox, and wait to be accepted.
                </p>
            </Topic>
            <Topic id="connect" step={4} title="Join" icon={GameControllerIcon}>
                <p>
                    Everthorn is in Minecraft's <strong>Friends</strong> tab, in the top right. On PC, you can also use <CopyChip value="play.everthorn.net" label="Server address" />
                </p>
            </Topic>
        </Chapter>
    );
}
