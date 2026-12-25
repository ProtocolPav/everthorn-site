import { ArrowsOutIcon, CompassIcon, DoorIcon, FeatherIcon, PlantIcon, ProhibitIcon, PuzzlePieceIcon } from "@phosphor-icons/react";

import { useGetWorldV1GuildsMeWorldsGet } from "@/api/nexuscore/worlds/worlds.ts";
import { ComingSoonTag } from "@/components/admin/coming-soon.tsx";
import { DimensionIcon } from "@/components/admin/dimension.tsx";
import { Chapter, ItemSlot, No, Picture, TextLink, Topic, Verdict } from "../parts";

const BORDERS = [
    { key: "overworld_border", dimension: "minecraft:overworld", name: "Overworld" },
    { key: "nether_border", dimension: "minecraft:nether", name: "Nether" },
    { key: "end_border", dimension: "minecraft:the_end", name: "The End" },
] as const;

const BANNED_FARMS = [
    { item: "totem_of_undying", name: "Raid farms" },
    { item: "nether_star", name: "Boss farms", detail: "Wither, Dragon, Warden" },
    { item: "obsidian", name: "Nether portal farms" },
    { item: "bamboo", name: "0-tick farms" },
    { item: "slime_block", name: "Flying machines" },
    { item: "ender_pearl", name: "Chunk loaders" },
];

/** Where the borders are right now, straight from the API. */
function Borders() {
    const { data: world, isError } = useGetWorldV1GuildsMeWorldsGet();

    return (
        <>
            <p>
                Every dimension has a <strong>round</strong> border, and it's <No>deadly</No>. Go past it and you die. {isError ? "We can't load the sizes right now." : "Where they are now, in blocks:"}
            </p>
            <dl data-slot="border-sizes" className="grid max-w-md grid-cols-3 gap-3 sm:gap-4">
                {BORDERS.map(({ key, name, dimension }) => (
                    <div key={key} className="grid grid-cols-[auto_1fr] items-center gap-x-2.5">
                        <DimensionIcon dimension={dimension} className="row-span-2 size-8 max-sm:hidden" />
                        <dt className="flex items-center gap-1.5 text-sm leading-5 max-sm:col-span-2">
                            <DimensionIcon dimension={dimension} className="sm:hidden" />
                            {name}
                        </dt>
                        <dd className="text-xl leading-6 font-bold text-foreground tabular-nums max-sm:col-span-2">
                            {world ? (
                                Math.floor(world[key]).toLocaleString("en-US")
                            ) : isError ? (
                                <span aria-label="Unknown">?</span>
                            ) : (
                                <span aria-label="Loading" className="block h-6 w-14 animate-pulse rounded bg-foreground/10 motion-reduce:animate-none" />
                            )}
                        </dd>
                    </div>
                ))}
            </dl>
        </>
    );
}

/** For a wiki page that isn't written yet. */
function SoonTag() {
    return <ComingSoonTag className="bg-violet-500/15 align-middle text-violet-700 dark:text-violet-300" />;
}

export function World() {
    return (
        <Chapter id="world" lead="Everthorn is the Minecraft you know, plus a few changes of our own.">
            <Topic id="borders" title="World borders" icon={CompassIcon}>
                <Borders />
            </Topic>
            <Topic id="the-end" title="The End grows" icon={ArrowsOutIcon}>
                <div className="flex items-start gap-4">
                    <div className="grid flex-1 gap-2.5">
                        <p>
                            Most of the End is still out of reach. Offer up items at the <strong>Altar</strong>, and its border moves further out for everyone.
                        </p>
                        <p>
                            How the Altar works: <SoonTag />
                        </p>
                    </div>
                    <Picture
                        src="/guidelines/altar.webp"
                        alt="The Altar: a dark stone lectern in a purple hall in the End"
                        className="size-24 shrink-0 overflow-hidden rounded-lg sm:size-28"
                        imageClassName="size-full origin-[46%_60%] scale-160"
                    />
                </div>
            </Topic>
            <Topic id="nether-portal" title="Nether portal" icon={DoorIcon}>
                <p>
                    There's <strong>only one</strong>, at spawn in <TextLink to="/wiki/$slug" params={{ slug: "caedarns_keep" }}>Caedarn's Keep</TextLink>. Everyone shares it, so our roads get used.
                </p>
            </Topic>
            <Topic id="elytra" title="Elytra" icon={FeatherIcon}>
                <p>
                    They <strong>can't have Mending</strong>, so they won't last forever. That's on purpose: we want people out on our <strong>roads</strong>.
                </p>
            </Topic>
            <Topic id="farms" title="Farms" icon={PlantIcon}>
                <p>
                    Redstone farms are welcome, but they <strong>must be decorated</strong>. We want the world to stay nice to look at, and a big ugly farm next door can ruin someone's view.
                </p>
                <p>
                    So think about <strong>where</strong> you build and <strong>how</strong>, and make it fit what's around it.
                </p>
                <ul className="grid gap-1">
                    <Verdict ok>
                        Spaced out and a reasonable size
                    </Verdict>
                    <Verdict ok={false}>Tall or floating</Verdict>
                </ul>
            </Topic>
            <Topic id="banned-farms" title="Banned farms" icon={ProhibitIcon} kind="no">
                <p>
                    <No>Not allowed</No>, because they cause lag or upset the balance.
                </p>
                <ul className="mt-1 grid grid-cols-2 gap-x-3 gap-y-3 sm:gap-x-4">
                    {BANNED_FARMS.map(({ item, name, detail }) => (
                        <li key={item} className="flex items-center gap-2.5 leading-snug text-foreground sm:gap-3">
                            <ItemSlot item={item} className="max-sm:size-9 max-sm:[&_img]:size-6" />
                            <span>
                                {name}
                                {detail && <span className="block text-sm text-muted-foreground">{detail}</span>}
                            </span>
                        </li>
                    ))}
                </ul>
            </Topic>
            <Topic id="addons" title="Addons" icon={PuzzlePieceIcon}>
                <p>
                    We're not quite vanilla. There are <strong>exclusive items</strong> and changes to the End. Full list: <SoonTag />
                </p>
            </Topic>
        </Chapter>
    );
}
