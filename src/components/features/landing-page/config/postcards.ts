interface Postcard {
    image: string;
    alt: string;
    title: string;
    message: string;
    /** The event's page. */
    event: string;
    /** How crooked it lies on the pile, in degrees. */
    tilt: number;
}

const PICTURES = "/landing/postcards";

/** From past events, top of the pile first. The pictures are small copies of the ones in `public/events`. */
export const POSTCARDS: Postcard[] = [
    {
        image: `${PICTURES}/anniversary-6.jpg`,
        alt: "A dozen players in costumes and armour, posing on green steps",
        title: "Our sixth anniversary",
        message: "We tried to take one normal photo.",
        event: "anniversary-festival-6",
        tilt: -3,
    },
    {
        image: `${PICTURES}/fishing-bonanza.jpg`,
        alt: "The Fishing Bonanza logo with four bright fish, over a harbour",
        title: "Fishing Bonanza",
        message: "Four days of fishing. Nobody came back relaxed.",
        event: "fishing-bonanza",
        tilt: 4,
    },
    {
        image: `${PICTURES}/build-battle-xxl.jpg`,
        alt: "The XXL Ruins Build Battle logo in a dark ruined gateway",
        title: "XXL Ruins Build Battle",
        message: "A month of hard work to make something look abandoned.",
        event: "ruins-build-battle",
        tilt: -5,
    },
    {
        image: `${PICTURES}/uhc-5-teaser.jpg`,
        alt: "The Everthorn UHC 5 logo in front of enormous cliffs",
        title: "Ultra Hardcore 5",
        message: "Everyone got extra hearts. It didn't help.",
        event: "uhc-5",
        tilt: 2.5,
    },
    {
        image: `${PICTURES}/halloween-2026.jpg`,
        alt: "The Halloween Raffle logo in a dark corridor with spider heads on poles",
        title: "Halloween Raffle",
        message: "Tickets cost candy corn. Candy corn costs giant spiders.",
        event: "halloween-raffle",
        tilt: -2,
    },
    {
        image: `${PICTURES}/dragon-fight.jpg`,
        alt: "The Dragon Battle logo at an altar in the End, under a purple sky",
        title: "The Dragon Battle",
        message: "All of us against one dragon. She brought friends.",
        event: "dragon-fight",
        tilt: 5,
    },
];
