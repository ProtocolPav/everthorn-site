interface Build {
    name: string;
    image: string;
    /** What is in the picture, for people who can't see it. */
    alt: string;
    caption: string;
    /** Its wiki page. */
    wiki: string;
}

const PICTURES = "https://cdn.everthorn.net/img";

/** Real places in Everthorn, in the order the page walks past them. */
export const BUILDS: Build[] = [
    {
        name: "The Athenaeum",
        image: `${PICTURES}/athenaeum.png`,
        alt: "A long white library with a green copper dome, on top of a terraced hill",
        caption: "The library on the hill. The toy town borrowed its roof.",
        wiki: "the_athenaeum",
    },
    {
        name: "Ceras",
        image: `${PICTURES}/ceras.png`,
        alt: "White towers around a harbour with small green fields, at sunset",
        caption: "White towers around the water. Come for the sunset, bring a boat.",
        wiki: "ceras",
    },
    {
        name: "Gal Daral",
        image: `${PICTURES}/gal_daral.png`,
        alt: "A huge statue of a dwarf holding an axe over a snowy mountain city at night",
        caption: "A dwarven city in the snow. You'll know when you're close.",
        wiki: "dwarven_city",
    },
    {
        name: "Shroomland",
        image: `${PICTURES}/shroomland.png`,
        alt: "Timber halls around a yard with a red and white striped tent",
        caption: "Timber halls, flower beds, and a tent you can spot from the road.",
        wiki: "shroomland",
    },
    {
        name: "Lost Creek",
        image: `${PICTURES}/lost_creek.png`,
        alt: "A lamplit town in the red badlands at night, with a ghast floating above it",
        caption: "A town in the badlands. Yes, that's a ghast.",
        wiki: "lost_creek",
    },
    {
        name: "Redbeard Industries",
        image: `${PICTURES}/redbeard_industries.png`,
        alt: "Wooden roofs and colourful market awnings between trees, beside a river",
        caption: "Wooden roofs, a busy market, and serious business. Allegedly.",
        wiki: "redbeard_industries",
    },
    {
        name: "Spawn Village",
        image: `${PICTURES}/spawn.png`,
        alt: "A brick room with flowers, a lantern and a large painting on the wall",
        caption: "Where everybody starts. Please don't eat the flowers.",
        wiki: "spawn_village",
    },
];
