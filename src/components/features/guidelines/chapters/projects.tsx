import { BlueprintIcon, BookOpenTextIcon, ChatsCircleIcon, GiftIcon, HandshakeIcon, MapPinIcon, PaintBrushIcon } from "@phosphor-icons/react";

import { Chapter, CopyChip, ItemSlot, Picture, Steps, TextLink, Topic, TopicGroup } from "../parts";

const SKILLS = [
    { item: "bricks", name: "Building" },
    { item: "lantern", name: "Interiors" },
    { item: "cherry_sapling", name: "Landscaping" },
    { item: "dirt_path", name: "Roads" },
];

const BENEFITS = [
    { icon: MapPinIcon, name: "A pin on the map,", text: "so everyone can find your build." },
    { icon: ChatsCircleIcon, name: "A Discord thread", text: "to share your progress." },
    { icon: BookOpenTextIcon, name: "A wiki page", text: "for its lore and its story." },
];

/** What people can each bring to a project, as the recipe that makes one. */
function ProjectRecipe() {
    return (
        <div data-slot="project-recipe" className="@container px-4 py-4 md:px-6">
            <div className="flex flex-col items-center gap-3 @lg:flex-row @lg:gap-5">
                <ul aria-label="What people can work on" className="grid w-full grid-cols-2 gap-x-3 gap-y-2 @lg:w-auto @lg:grid-cols-[auto_auto] @lg:shrink-0 @lg:gap-x-5 @lg:gap-y-3">
                    {SKILLS.map(({ item, name }) => (
                        <li key={item} className="flex items-center gap-2.5 text-foreground">
                            <ItemSlot item={item} />
                            {name}
                        </li>
                    ))}
                </ul>
                <svg aria-hidden viewBox="0 0 11 9" shapeRendering="crispEdges" className="w-9 shrink-0 fill-(--tone) @max-lg:rotate-90 @lg:w-11">
                    <path d="M0 3h6v3H0zM6 0h1v9H6zM7 1h1v7H7zM8 2h1v5H8zM9 3h1v3H9zM10 4h1v1h-1z" />
                </svg>
                <Picture
                    src="/guidelines/redbeard-industries.webp"
                    alt="A village of wooden houses and market tents by a lake, with gardens between them and dirt paths leading everywhere"
                    className="w-full min-w-0 border-3 border-t-black/45 border-r-white/20 border-b-white/20 border-l-black/45 @lg:flex-1 dark:border-t-black dark:border-l-black dark:border-r-white/15 dark:border-b-white/15"
                    imageClassName="aspect-5/2 rounded-none object-[50%_85%] @lg:aspect-9/4"
                />
            </div>
        </div>
    );
}

export function Projects() {
    return (
        <Chapter id="projects" lead="Everything we build is a project, and we build best together.">
            <Topic id="why-projects" title="Why projects?" icon={BlueprintIcon} className="border-b-0!">
                <p>
                    They keep our world <strong>organised and nice to look at</strong>. You can still build close to others! Just think about how your project <strong>fits into the world as a whole</strong>.
                </p>
            </Topic>
            <TopicGroup id="projects-together" label="Build together" mark={<ItemSlot item="crafting_table" />}>
                <ProjectRecipe />
                <Topic id="join-a-project" title="Join a project" icon={HandshakeIcon}>
                    <p>
                        <strong>You don't need your own to start building.</strong> Ask to help with someone else's, or invite people to yours. That's how Everthorn works best.
                    </p>
                </Topic>
                <Topic id="do-what-you-enjoy" title="Do what you enjoy" icon={PaintBrushIcon}>
                    <p>
                        Not into interiors? Someone else loves them. Do the parts you like, and <strong>ask for help with the rest</strong>.
                    </p>
                </Topic>
            </TopicGroup>
            <TopicGroup id="projects-start" label="Start your own" mark={<ItemSlot item="writable_book" />}>
                <Steps>
                    <Topic id="find-a-spot" step={1} title="Find a spot">
                        <p>
                            Look in game or on the <TextLink to="/map">world map</TextLink>, and note the coordinates. Right next to someone else's project is fine, <strong>if they're okay with it</strong>.
                        </p>
                    </Topic>
                    <Topic id="apply" step={2} title="Apply">
                        <p>
                            Think of what you want to build. Then run <CopyChip value="/project apply" label="Command" /> on Discord with a name, a description and the coordinates.
                        </p>
                    </Topic>
                    <Topic id="approval" step={3} title="Get approved">
                        <p>
                            A Community Manager takes a look, and then you can start. <strong>Most projects get a yes.</strong> It's only a no if the idea is way out of scope, or a neighbour isn't okay with it being so close.
                        </p>
                    </Topic>
                    <Topic id="roads" step={4} title="Connect a road">
                        <p>
                            <strong>Every project must connect to our roads</strong>, so people can travel the whole world. We know it's a hassle, so a simple dirt path will do. You can always ask our road builders to improve it.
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
