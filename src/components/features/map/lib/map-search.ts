import type { OnlineMember, PinOut, ProjectOut } from "@/api/nexuscore/model";
import { playerMarkerId } from "@/components/features/map/lib/player-marker-id.ts";
import { dimensionLayer, isDimension } from "@/lib/dimensions.ts";

/** Something the map can go to. */
export interface Place {
    /** Its marker on the map. */
    id: string;
    name: string;
    /** Other names it's known by. */
    aliases?: string[];
    /** The id of its pin toggle, or `spot` for typed coordinates. */
    kind: string;
    layer: string;
    x: number;
    z: number;
    /** How far the place reaches, in blocks. */
    radius?: number;
    /** For players. */
    xuid?: string | null;
    /** A player only some can see. */
    hidden?: boolean;
}

export const SPOT = "spot";

/** The pin toggle of each type of pin. */
export const PIN_KINDS: Record<string, string> = { relic: "relics", farm: "farms", shop: "shops" };

/** What people call each kind, so "shop" lists the shops. */
const KIND_WORDS: Record<string, string> = {
    projects: "project",
    players: "player",
    relics: "landmark",
    farms: "farm",
    shops: "shop",
    quests: "quest",
};

/** Every project and pin, as the map shows them. A project linked to a pin is one place, at the pin. */
export function listPlaces(projects: ProjectOut[], pins: PinOut[]): Place[] {
    const linked = new Map(projects.flatMap((project) => (project.pin_id === null ? [] : [[project.pin_id, project] as const])));
    return [
        ...projects.flatMap((project): Place[] =>
            project.pin_id !== null || !isDimension(project.dimension)
                ? []
                : [{ id: `project:${project.project_id}`, name: project.name, kind: "projects", ...placed(project) }],
        ),
        ...pins.flatMap((pin): Place[] => {
            const kind = PIN_KINDS[pin.pin_type];
            const project = linked.get(pin.id);
            if (!kind || !isDimension(pin.dimension)) return [];
            return [{ id: `pin:${pin.id}`, name: pin.name, aliases: project && [project.name], kind, ...placed(pin) }];
        }),
    ];
}

export function listPlayers(players: OnlineMember[]): Place[] {
    return players
        .map((player) => ({
            id: playerMarkerId(player),
            name: player.whitelist ?? "",
            kind: "players",
            ...placed({ dimension: player.dimension, coordinates: player.location }),
            xuid: player.xuid,
            hidden: player.hidden,
        }))
        .filter((player) => player.name)
        .sort((a, b) => a.name.localeCompare(b.name));
}

function placed({ dimension, coordinates: [x, , z] }: { dimension: string; coordinates: number[] }) {
    return { layer: dimensionLayer(dimension), x, z };
}

/** Without capitals, accents and punctuation, so "limes" finds "Lime's". */
function fold(text: string): string {
    return text
        .normalize("NFD")
        .replace(/\p{M}|['’`]/gu, "")
        .toLowerCase()
        .replace(/[^\p{L}\p{N}]+/gu, " ")
        .trim();
}

/** One letter wrong, missing, extra, or two swapped. */
function isOneTypo(a: string, b: string): boolean {
    if (Math.abs(a.length - b.length) > 1) return false;
    let start = 0;
    while (start < a.length && a[start] === b[start]) start++;
    const [restA, restB] = [a.slice(start), b.slice(start)];
    return (
        restA.slice(1) === restB.slice(1) ||
        restA.slice(1) === restB ||
        restA === restB.slice(1) ||
        (restA[0] === restB[1] && restA[1] === restB[0] && restA.slice(2) === restB.slice(2))
    );
}

/** Shorter words are too easy to mistake for others. */
const TYPO_FROM = 4;

function scoreWord(typed: string, word: string, forgiving: boolean): number {
    if (word === typed) return 4;
    if (word.startsWith(typed)) return 3;
    if (typed.length > 1 && word.includes(typed)) return 1.5;
    if (!forgiving || typed.length < TYPO_FROM) return 0;
    const starts = [-1, 0, 1].map((extra) => word.slice(0, typed.length + extra));
    return starts.some((start) => isOneTypo(typed, start)) ? 1 : 0;
}

/** How well a name fits what was typed; 0 when it doesn't. Every typed word has to be found. */
function scoreName(typed: string, name: string, kind: string, forgiving: boolean): number {
    const folded = fold(name);
    const words = folded.split(" ");
    const typedWords = typed.split(" ");
    let total = 0;
    for (const typedWord of typedWords) {
        const best = Math.max(...words.map((word) => scoreWord(typedWord, word, forgiving)));
        const ofKind = (KIND_WORDS[kind] ?? "").startsWith(typedWord.replace(/s$/, "")) && typedWord.length > 2 ? 0.5 : 0;
        const score = Math.max(best, ofKind);
        if (score === 0) return folded.replaceAll(" ", "").startsWith(typed.replaceAll(" ", "")) ? 2 : 0;
        total += score;
    }
    return total / typedWords.length + (folded.startsWith(typed) ? 2 : 0) + (folded === typed ? 3 : 0);
}

/** The places that fit, best first. A typo is only forgiven when nothing fits as it was typed. */
export function searchPlaces(query: string, places: Place[]): Place[] {
    const typed = fold(query);
    if (!typed) return [];
    const exact = rank(typed, places, false);
    return exact.length > 0 ? exact : rank(typed, places, true);
}

function rank(typed: string, places: Place[], forgiving: boolean): Place[] {
    return places
        .map((place) => ({
            place,
            score: Math.max(...[place.name, ...(place.aliases ?? [])].map((name) => scoreName(typed, name, place.kind, forgiving))),
        }))
        .filter(({ score }) => score > 0)
        .sort(
            (a, b) =>
                b.score - a.score ||
                Number(b.place.kind === "players") - Number(a.place.kind === "players") ||
                // More of a short name was typed
                a.place.name.length - b.place.name.length ||
                a.place.name.localeCompare(b.place.name),
        )
        .map(({ place }) => place);
}

/** Typed coordinates: X and Z, or X, Y and Z like the ones the map copies. */
export function readSpot(query: string, layer: string): Place | null {
    const numbers = query.trim().split(/[\s,]+/);
    if (numbers.length < 2 || numbers.length > 3 || !numbers.every((number) => /^-?\d+(\.\d+)?$/.test(number))) return null;
    const [x, z] = [Number(numbers[0]), Number(numbers[numbers.length - 1])];
    return { id: `${SPOT}:${x},${z}`, name: `${x}, ${z}`, kind: SPOT, layer, x, z };
}

/** The places closest to a point on a layer, nearest first. */
export function nearbyPlaces(places: Place[], [x, z]: number[], layer: string, count: number): Place[] {
    const distance = (place: Place) => Math.hypot(place.x - x, place.z - z);
    return places
        .filter((place) => place.layer === layer)
        .sort((a, b) => distance(a) - distance(b))
        .slice(0, count);
}
