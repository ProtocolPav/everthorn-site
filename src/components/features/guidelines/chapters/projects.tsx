import { BookOpenTextIcon, BoundingBoxIcon, ChatsCircleIcon, GiftIcon, MapPinIcon } from "@phosphor-icons/react";

import { Chapter, CopyChip, No, Picture, Steps, TextLink, Topic } from "../parts";

const BENEFITS = [
    { icon: MapPinIcon, name: "A pin on the map,", text: "so everyone can find your build." },
    { icon: ChatsCircleIcon, name: "A Discord thread", text: "to share your progress." },
    { icon: BookOpenTextIcon, name: "A wiki page", text: "for its lore and its story." },
];

export function Projects() {
    return (
        <Chapter
            id="projects"
            lead={
                <>
                    How we organise and show off builds. <strong>Every build is one.</strong>
                </>
            }
        >
            <Steps>
                <Topic id="find-a-spot" step={1} title="Find a spot">
                    <p>
                        Look in game or on the <TextLink to="/map">world map</TextLink>, and note the coordinates. <strong>Leave some room</strong> to the projects around you.
                    </p>
                </Topic>
                <Topic id="apply" step={2} title="Apply">
                    <p>
                        Run <CopyChip value="/project apply" label="Command" /> on Discord with a name, a description and coordinates.
                    </p>
                </Topic>
                <Topic id="build" step={3} title="Build it">
                    <p>
                        Start once a Community Manager has <strong>approved</strong> it.
                    </p>
                </Topic>
                <Topic id="roads" step={4} title="Connect a road">
                    <p>
                        <strong>Every project must connect to our road system</strong>, so people can walk there. A simple dirt path is fine, and you can always ask for help.
                    </p>
                    <Picture
                        src="/guidelines/redbeard-industries.webp"
                        alt="Dirt paths between wooden houses and colourful market tents, next to a lake"
                        imageClassName="aspect-3/1 object-[50%_80%]"
                    />
                </Topic>
            </Steps>
            <Topic id="start-small" title="Start small" icon={BoundingBoxIcon}>
                <p>
                    Large projects are <No>denied</No> until you've finished <strong>at least one</strong> other.
                </p>
            </Topic>
            <Topic id="project-benefits" title="What you get" icon={GiftIcon}>
                <ul className="grid gap-2">
                    {BENEFITS.map(({ icon: BenefitIcon, name, text }) => (
                        <li key={name} className="flex gap-2.5">
                            <BenefitIcon aria-hidden weight="duotone" className="mt-0.75 size-5 shrink-0 text-(--tone)" />
                            <span>
                                <strong>{name}</strong> {text}
                            </span>
                        </li>
                    ))}
                </ul>
            </Topic>
        </Chapter>
    );
}
