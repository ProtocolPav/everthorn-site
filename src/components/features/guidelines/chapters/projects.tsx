import { BlueprintIcon, BookOpenTextIcon, ChatsCircleIcon, GiftIcon, HandshakeIcon, MapPinIcon, PaintBrushIcon } from "@phosphor-icons/react";

import { Chapter, CopyChip, ItemSlot, SoonTag, Steps, TextLink, Topic, TopicGroup } from "../parts";

const SKILLS = [
    { item: "bricks", name: "Building" },
    { item: "lantern", name: "Interiors" },
    { item: "cherry_sapling", name: "Landscaping" },
    { item: "dirt_path", name: "Roads" },
];

const BENEFITS = [
    { icon: MapPinIcon, name: "A pin on the map", text: "to find it" },
    { icon: ChatsCircleIcon, name: "A Discord thread", text: "for updates" },
    { icon: BookOpenTextIcon, name: "A wiki page", text: "for its story" },
];

export function Projects() {
    return (
        <Chapter id="projects" lead="Everything we build is a project, and we build best together.">
            <Topic id="why-projects" title="Why projects?" icon={BlueprintIcon} className="border-b-0!">
                <p>
                    They keep our world <strong>organised and nice to look at</strong>. Think about how yours <strong>fits into the world as a whole</strong>. <TextLink to="/guidelines/explained" hash="projects">How we work, explained</TextLink>
                </p>
            </Topic>
            <TopicGroup id="projects-together" label="Build together" mark={<ItemSlot item="crafting_table" />}>
                <Topic id="join-a-project" title="Join a project" icon={HandshakeIcon}>
                    <p>
                        <strong>You don't need your own to start building.</strong> Ask to help with someone else's, or invite people to yours.
                    </p>
                    <p>
                        Discord channel: <SoonTag />
                    </p>
                </Topic>
                <Topic id="do-what-you-enjoy" title="Do what you enjoy" icon={PaintBrushIcon}>
                    <p>
                        Not into interiors? Someone else loves them. Do the parts you like, and <strong>ask for help with the rest</strong>.
                    </p>
                    <ul className="grid max-w-sm grid-cols-2 gap-x-3 gap-y-2">
                        {SKILLS.map(({ item, name }) => (
                            <li key={item} className="flex items-center gap-2.5 text-foreground">
                                <ItemSlot item={item} className="size-8 border-2 [&_img]:size-5.5" />
                                {name}
                            </li>
                        ))}
                    </ul>
                </Topic>
            </TopicGroup>
            <TopicGroup id="projects-start" label="Start your own" mark={<ItemSlot item="writable_book" />}>
                <Steps>
                    <Topic id="find-a-spot" step={1} title="Find a spot">
                        <p>
                            Look in game or on the <TextLink to="/map">world map</TextLink>, and note the coordinates. Close to someone else? <strong>Check they're okay with it.</strong>
                        </p>
                    </Topic>
                    <Topic id="apply" step={2} title="Apply">
                        <p>
                            Run <CopyChip value="/project apply" label="Command" /> on Discord, and say <strong>what you'll build and where</strong>.
                        </p>
                    </Topic>
                    <Topic id="approval" step={3} title="Get approved">
                        <p>
                            Wait for a Community Manager to take a look. <strong>Most projects get a yes</strong>, unless it's way out of scope or a neighbour minds.
                        </p>
                    </Topic>
                    <Topic id="roads" step={4} title="Connect a road">
                        <p>
                            <strong>Every project must connect to our roads</strong>, so people can travel the whole world. A dirt path will do, and our road builders can help.
                        </p>
                    </Topic>
                </Steps>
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
            </TopicGroup>
        </Chapter>
    );
}
