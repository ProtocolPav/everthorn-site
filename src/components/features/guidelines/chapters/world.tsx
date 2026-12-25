import { ComingSoonTag } from "@/components/admin/coming-soon.tsx";
import { BulletList, Chapter, ItemSlot, Picture, Text, Topic } from "../parts";

const LIMITS = [
    { item: "flint_and_steel", title: "One Nether portal", text: "There's a single portal for everyone, so our roads get used." },
    { item: "compass", title: "Round world borders", text: "Every dimension has a circular border. The Overworld's is 2,000 blocks." },
    { item: "elytra", title: "No Mending on elytra", text: "They wear out, and can't be enchanted to repair themselves." },
];

const BANNED_FARMS = [
    { item: "totem_of_undying", name: "Raid farms" },
    { item: "nether_star", name: "Boss farms", detail: "Wither, Dragon, Warden" },
    { item: "obsidian", name: "Nether portal farms" },
    { item: "bamboo", name: "0-tick farms" },
    { item: "slime_block", name: "Flying machines" },
    { item: "ender_pearl", name: "Chunk loaders" },
];

export function World() {
    return (
        <Chapter id="world" intro="A few limits keep progression natural and the world shared. The game enforces these for you, so you can't break them by accident.">
            <ul className="grid gap-7">
                {LIMITS.map(({ item, title, text }) => (
                    <li key={item} className="flex gap-4">
                        <ItemSlot item={item} />
                        <div>
                            <h3 className="text-lg leading-snug font-bold tracking-normal">{title}</h3>
                            <Text>{text}</Text>
                        </div>
                    </li>
                ))}
            </ul>

            <div className="grid items-center gap-x-10 gap-y-6 sm:grid-cols-[minmax(0,1fr)_minmax(0,17rem)]">
                <Topic id="the-end" title="The End grows with us">
                    <Text>The End has a border too, but this one moves. Sacrifice items to the Altar, and it expands for everyone.</Text>
                </Topic>
                <Picture src="/guidelines/altar.webp" alt="The Altar: a dark stone lectern in a purple hall in the End" imageClassName="aspect-4/3" />
            </div>

            <Topic id="farms" title="Farms">
                <Text>You're welcome to build redstone farms, as long as they're good neighbours too.</Text>
                <BulletList>
                    <li>Keep them a reasonable size, and spaced out.</li>
                    <li>Decorate them. Every farm needs it.</li>
                    <li>Don't build them tall or floating.</li>
                </BulletList>

                <h4 className="mt-8 mb-4 text-[17px] font-bold tracking-normal text-red-700 md:text-[17px] dark:text-red-300">These farms aren't allowed</h4>
                <ul className="grid grid-cols-1 gap-x-6 gap-y-4 min-[420px]:grid-cols-2 xl:grid-cols-3">
                    {BANNED_FARMS.map(({ item, name, detail }) => (
                        <li key={item} className="flex items-center gap-3.5">
                            <ItemSlot item={item} />
                            <span className="leading-snug">
                                {name}
                                {detail && <span className="block text-sm text-muted-foreground">{detail}</span>}
                            </span>
                        </li>
                    ))}
                </ul>
                <Text className="mt-5">They cause lag or throw off the balance of the world.</Text>
            </Topic>

            <Topic id="addons" title="Not quite vanilla">
                <Text>
                    Everthorn runs third-party addons and custom server software, with exclusive items and changes to the End. A page about all of it is on its way. <ComingSoonTag className="ml-1 bg-violet-500/15 align-middle text-violet-700 dark:text-violet-300" />
                </Text>
            </Topic>
        </Chapter>
    );
}
