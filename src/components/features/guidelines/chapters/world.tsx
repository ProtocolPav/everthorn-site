import { ArrowsOutIcon, CompassIcon, DoorIcon, FeatherIcon, PlantIcon, ProhibitIcon, PuzzlePieceIcon } from "@phosphor-icons/react";

import { useGetWorldV1GuildsMeWorldsGet } from "@/api/nexuscore/worlds/worlds.ts";
import { ComingSoonTag } from "@/components/admin/coming-soon.tsx";
import { Chapter, ItemSlot, No, Picture, Topic, Verdict } from "../parts";

const BORDERS = [
    { key: "overworld_border", name: "Overworld" },
    { key: "nether_border", name: "Nether" },
    { key: "end_border", name: "The End" },
] as const;

const BANNED_FARMS = [
    { item: "totem_of_undying", name: "Raid farms" },
    { item: "nether_star", name: "Boss farms", detail: "Wither, Dragon, Warden" },
    { item: "obsidian", name: "Nether portal farms" },
    { item: "bamboo", name: "0-tick farms" },
    { item: "slime_block", name: "Flying machines" },
    { item: "ender_pearl", name: "Chunk loaders" },
];

/** Where the borders are right now. Without the sizes when the API can't say. */
function Borders() {
    const { data: world, isError } = useGetWorldV1GuildsMeWorldsGet();
    const rule = (
        <>
            Every dimension has a <strong>round</strong> border.
        </>
    );
    if (isError) return <p>{rule}</p>;

    return (
        <>
            <p>{rule} In blocks, they're now at:</p>
            <dl data-slot="border-sizes" className="grid max-w-sm grid-cols-3 gap-4">
                {BORDERS.map(({ key, name }) => (
                    <div key={key}>
                        <dt className="text-sm leading-5">{name}</dt>
                        <dd className="text-xl leading-7 font-bold text-foreground tabular-nums">
                            {world ? world[key].toLocaleString("en-US") : <span aria-label="Loading" className="block h-7 w-16 animate-pulse rounded bg-foreground/10 motion-reduce:animate-none" />}
                        </dd>
                    </div>
                ))}
            </dl>
        </>
    );
}

export function World() {
    return (
        <Chapter id="world" lead="A few limits keep progression natural and the world shared.">
            <Topic id="borders" title="World borders" icon={CompassIcon}>
                <Borders />
            </Topic>
            <Topic id="the-end" title="The End grows" icon={ArrowsOutIcon}>
                <p>
                    This border moves. Sacrifice items to the <strong>Altar</strong>, and it expands for everyone.
                </p>
                <Picture src="/guidelines/altar.webp" alt="The Altar: a dark stone lectern in a purple hall in the End" imageClassName="aspect-3/1 object-[50%_60%]" />
            </Topic>
            <Topic id="nether-portal" title="Nether portal" icon={DoorIcon}>
                <p>
                    There's <strong>only one</strong>, and everyone shares it. That way our roads get used.
                </p>
            </Topic>
            <Topic id="elytra" title="Elytra" icon={FeatherIcon}>
                <p>
                    They <strong>can't be enchanted with Mending</strong>, so they wear out in the end.
                </p>
            </Topic>
            <Topic id="farms" title="Farms" icon={PlantIcon}>
                <p>You're welcome to build redstone farms, as long as they're good neighbours too.</p>
                <ul className="grid gap-1">
                    <Verdict ok>
                        <strong>Decorated</strong>, spaced out and a reasonable size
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
                    We're not quite vanilla. There are <strong>exclusive items</strong> and changes to the End. Full list:{" "}
                    <ComingSoonTag className="bg-violet-500/15 align-middle text-violet-700 dark:text-violet-300" />
                </p>
            </Topic>
        </Chapter>
    );
}
