import { PASTELS, tileLayer, type TileName } from "@/components/features/landing-page/config/town-tiles.ts";
import { DOGS, GUEST_PATH, HOUSEWARMING, NEIGHBOURS, YOU, type Neighbour } from "@/components/features/landing-page/config/town-people.ts";
import { CHIMNEYS, FIREWORK_SPOTS, GROUND, PLAZA, WINDMILL_HUB, YOUR_CHIMNEY } from "@/components/features/landing-page/config/town-spots.ts";
import { cellIndex, inGrid, type Cell, type TownLight } from "@/components/features/landing-page/lib/town-grid.ts";
import { FACES, type QuadWriter } from "@/components/features/landing-page/lib/town-mesh.ts";
import { clamp, mix, smooth, type Vec3 } from "@/components/features/landing-page/lib/town-math.ts";

/** A place and a way round: the three axes a shape's own x, y and z point along. */
interface Pose {
    at: Vec3;
    x: Vec3;
    y: Vec3;
    z: Vec3;
}

interface Paint {
    /** One tile for all faces, or one per face in the order +x, -x, +y, -y, +z, -z. */
    tiles: number | number[];
    light: Vec3;
    glow?: number;
    ink?: boolean;
}

const TAU = Math.PI * 2;
const FULL_UV: [number, number][] = [[0, 16], [16, 16], [16, 0], [0, 0]];
const BRIGHT: Vec3 = [1, 1, 0];

function standing(at: Vec3, yaw = 0): Pose {
    const [s, c] = [Math.sin(yaw), Math.cos(yaw)];
    return { at, x: [c, 0, -s], y: [0, 1, 0], z: [s, 0, c] };
}

function place(pose: Pose, [x, y, z]: Vec3): Vec3 {
    return pose.at.map((a, i) => a + pose.x[i] * x + pose.y[i] * y + pose.z[i] * z) as Vec3;
}

/** The same pose moved to `offset` and turned around its own x axis, like an arm at the shoulder. */
function jointX(pose: Pose, offset: Vec3, angle: number): Pose {
    const [s, c] = [Math.sin(angle), Math.cos(angle)];
    return {
        at: place(pose, offset),
        x: pose.x,
        y: pose.y.map((y, i) => y * c + pose.z[i] * s) as Vec3,
        z: pose.z.map((z, i) => z * c - pose.y[i] * s) as Vec3,
    };
}

function jointY(pose: Pose, offset: Vec3, angle: number): Pose {
    const [s, c] = [Math.sin(angle), Math.cos(angle)];
    return {
        at: place(pose, offset),
        x: pose.x.map((x, i) => x * c - pose.z[i] * s) as Vec3,
        y: pose.y,
        z: pose.z.map((z, i) => z * c + pose.x[i] * s) as Vec3,
    };
}

function jointZ(pose: Pose, offset: Vec3, angle: number): Pose {
    const [s, c] = [Math.sin(angle), Math.cos(angle)];
    return {
        at: place(pose, offset),
        x: pose.x.map((x, i) => x * c + pose.y[i] * s) as Vec3,
        y: pose.y.map((y, i) => y * c - pose.x[i] * s) as Vec3,
        z: pose.z,
    };
}

function addBox(out: QuadWriter, pose: Pose, from: Vec3, to: Vec3, { tiles, light, glow = 0, ink }: Paint) {
    FACES.forEach(({ normal, corners }, face) => {
        out.quad(
            corners.map((corner) => place(pose, corner.map((c, i) => (c ? to[i] : from[i])) as Vec3)),
            FULL_UV,
            [0, 1, 2].map((i) => pose.x[i] * normal[0] + pose.y[i] * normal[1] + pose.z[i] * normal[2]) as Vec3,
            [light, light, light, light],
            { cell: [0, 0, 0], sway: 0, layer: typeof tiles === "number" ? tiles : tiles[face], birth: -1, glow, ink },
        );
    });
}

function lightAt(light: TownLight, [x, y, z]: Vec3): Vec3 {
    const cell = [Math.floor(x), Math.floor(y + 0.6), Math.floor(z)] as Cell;
    if (!inGrid(...cell)) return BRIGHT;
    const index = cellIndex(...cell);
    return [1, light.sky[index] / 15, light.block[index] / 15];
}

interface PersonMoves {
    /** Swing of the legs and arms, -1 to 1. */
    stride?: number;
    /** How far the right arm is raised, 0 to 1. */
    wave?: number;
    armSway?: number;
    /** Both arms reach forward, as when fishing. */
    reach?: number;
    headYaw?: number;
    headPitch?: number;
    hop?: number;
}

function addPerson(out: QuadWriter, look: number, at: Vec3, yaw: number, light: Vec3, moves: PersonMoves) {
    const { stride = 0, wave = 0, armSway = 0, reach = 0, headYaw = 0, headPitch = 0, hop = 0 } = moves;
    const part = (name: string) => tileLayer(`${name}_${look}` as TileName);
    const [face, hair, shirt, arm, legs] = [part("face"), part("hair"), part("shirt"), part("arm"), part("legs")];
    const body = standing([at[0], at[1] + hop, at[2]], yaw);

    for (const side of [-1, 1]) {
        const hip = jointX(body, [side * 0.135, 0.78, 0], stride * side * 0.75);
        addBox(out, hip, [-0.13, -0.78, -0.13], [0.13, 0, 0.13], { tiles: legs, light });

        const raised = side === -1 ? wave : 0;
        const shoulder = jointZ(jointX(body, [side * 0.385, 1.44, 0], -stride * side * 0.6 - reach * 1.25 + armSway * side * 0.2), [0, 0, 0], side * -0.05 + raised * -2.65);
        addBox(out, shoulder, [-0.12, -0.72, -0.12], [0.12, 0.06, 0.12], { tiles: arm, light });
    }
    addBox(out, body, [-0.265, 0.76, -0.14], [0.265, 1.5, 0.14], { tiles: shirt, light });
    const neck = jointX(jointY(body, [0, 1.5, 0], headYaw), [0, 0, 0], headPitch);
    addBox(out, neck, [-0.29, 0, -0.29], [0.29, 0.58, 0.29], { tiles: [hair, hair, hair, arm, face, hair], light });
}

function addNeighbour(out: QuadWriter, neighbour: Neighbour, index: number, time: number, light: TownLight) {
    const { look, does, at, to, facing, height = GROUND } = neighbour;
    const beat = time * 1.7 + index * 1.9;
    let yaw = (facing * Math.PI) / 180;
    let spot: Vec3 = [at[0], height, at[1]];
    const moves: PersonMoves = { headYaw: Math.sin(beat * 0.37) * 0.35, headPitch: Math.sin(beat * 0.53) * 0.08, armSway: Math.sin(beat) * 0.4 };

    if (does === "walks" && to) {
        const length = Math.hypot(to[0] - at[0], to[1] - at[1]);
        const lap = ((time * 0.75) / length) % 2;
        const along = lap < 1 ? lap : 2 - lap;
        spot = [mix(at[0], to[0], along), height, mix(at[1], to[1], along)];
        yaw = Math.atan2(to[0] - at[0], to[1] - at[1]) + (lap < 1 ? 0 : Math.PI);
        moves.stride = Math.sin(time * 6);
    } else if (does === "waves") {
        moves.wave = 0.88 + Math.sin(time * 7) * 0.12;
        moves.headYaw = 0.1;
    } else if (does === "chats") {
        // Every now and then an arm goes up to make a point.
        moves.wave = smooth(Math.sin(beat * 0.45 + index) * 4 - 3) * 0.55;
    } else if (does === "reads") {
        moves.headPitch = -0.12 + Math.sin(beat * 0.4) * 0.1;
    } else {
        moves.reach = 0.72 + Math.sin(beat * 0.6) * 0.05;
    }

    const own = lightAt(light, spot);
    addPerson(out, look, spot, yaw, own, moves);
    if (does === "fishes") {
        const rod = jointX(standing([spot[0], spot[1] + 1.15, spot[2]], yaw), [-0.32, 0, 0.55], -0.55);
        addBox(out, rod, [-0.035, -0.035, 0], [0.035, 0.035, 2.1], { tiles: tileLayer("planks_spruce"), light: own });
    }
}

function addDog(out: QuadWriter, x: number, z: number, facing: number, time: number, index: number, light: TownLight) {
    const spot: Vec3 = [x, GROUND, z];
    const paint: Paint = { tiles: tileLayer("wool_colored_white"), light: lightAt(light, spot) };
    const dark: Paint = { tiles: tileLayer("hair_5"), light: paint.light };
    const body = standing(spot, (facing * Math.PI) / 180);
    const back = jointX(body, [0, 0.22, -0.1], -0.6);
    addBox(out, back, [-0.17, 0, -0.28], [0.17, 0.32, 0.34], paint);
    for (const side of [-1, 1]) addBox(out, body, [side * 0.1 - 0.05, 0, 0.14], [side * 0.1 + 0.05, 0.42, 0.24], paint);
    const head = jointZ(jointY(body, [0, 0.62, 0.22], Math.sin(time * 0.8 + index * 2) * 0.3), [0, 0, 0], Math.max(0, Math.sin(time * 0.5 + index * 3) - 0.6) * 0.8);
    addBox(out, head, [-0.18, 0, -0.12], [0.18, 0.32, 0.16], paint);
    addBox(out, head, [-0.08, 0.02, 0.16], [0.08, 0.15, 0.34], paint);
    addBox(out, head, [-0.04, 0.1, 0.33], [0.04, 0.16, 0.36], dark);
    for (const side of [-1, 1]) {
        addBox(out, head, [side * 0.12 - 0.05, 0.32, -0.06], [side * 0.12 + 0.05, 0.43, 0.02], paint);
        addBox(out, head, [side * 0.1 - 0.03, 0.17, 0.155], [side * 0.1 + 0.03, 0.23, 0.17], dark);
    }
    addBox(out, body, [-0.14, 0.52, 0.06], [0.14, 0.6, 0.3], { tiles: tileLayer("wool_colored_red"), light: paint.light });
    const tail = jointY(body, [0, 0.18, -0.36], Math.sin(time * 11 + index) * 0.5);
    addBox(out, tail, [-0.05, -0.05, -0.36], [0.05, 0.05, 0], paint);
}

function alongPath(path: [number, number][], t: number): { at: [number, number]; yaw: number } {
    const lengths = path.slice(1).map(([x, z], i) => Math.hypot(x - path[i][0], z - path[i][1]));
    let left = clamp(t) * lengths.reduce((sum, length) => sum + length, 0);
    let leg = 0;
    while (leg < lengths.length - 1 && left > lengths[leg]) left -= lengths[leg++];
    const [[ax, az], [bx, bz]] = [path[leg], path[leg + 1]];
    const part = lengths[leg] === 0 ? 1 : left / lengths[leg];
    return { at: [mix(ax, bx, part), mix(az, bz, part)], yaw: Math.atan2(bx - ax, bz - az) };
}

/** You, looking at your plot, and the neighbours walking over one after another as the house goes up. */
function addHousewarming(out: QuadWriter, arrival: number, facing: number, time: number, light: TownLight) {
    const cheer = smooth((arrival - 0.9) * 10);
    const you: Vec3 = [YOU.at[0], GROUND, YOU.at[1]];
    // Until the house stands you look at the plot; then you turn round for the picture.
    addPerson(out, YOU.look, you, mix(Math.PI + facing, facing, smooth((arrival - 0.72) * 6)), lightAt(light, you), {
        headPitch: mix(-0.15, 0, cheer),
        wave: cheer * (0.88 + Math.sin(time * 7) * 0.12),
        hop: cheer * Math.abs(Math.sin(time * 4.4)) * 0.28,
    });
    HOUSEWARMING.forEach(({ look, at }, i) => {
        const walked = clamp((arrival - 0.12 - i * 0.075) / 0.36);
        if (walked === 0) return;
        const { at: spot, yaw } = alongPath([...GUEST_PATH, at], walked);
        const arrived = walked === 1;
        const place: Vec3 = [spot[0], GROUND, spot[1]];
        addPerson(out, look, place, arrived ? facing : yaw, lightAt(light, place), {
            stride: arrived ? 0 : Math.sin(walked * 46),
            wave: arrived ? cheer * (i % 2 ? 0.9 + Math.sin(time * 8 + i) * 0.1 : 0) : 0,
            headYaw: arrived ? Math.sin(time * 0.6 + i * 2) * 0.25 : 0,
            armSway: arrived ? Math.sin(time * 1.6 + i) * 0.4 : 0,
            hop: cheer * Math.abs(Math.sin(time * 4.4 + i * 0.7)) * 0.28,
        });
    });
}

function addWindmillSails(out: QuadWriter, time: number) {
    const hub = standing(WINDMILL_HUB);
    addBox(out, hub, [-0.4, -0.4, -1], [0.4, 0.4, 0.5], { tiles: tileLayer("log_cherry"), light: BRIGHT });
    for (let i = 0; i < 4; i++) {
        const blade = jointZ(hub, [0, 0, 0.1], time * 0.55 + (i * Math.PI) / 2);
        addBox(out, blade, [-0.12, 0, -0.1], [0.12, 7, 0.1], { tiles: tileLayer("log_cherry"), light: BRIGHT });
        for (let s = 0; s < 3; s++) addBox(out, blade, [0.12, 1.2 + s * 1.9, -0.04], [1.6, 3.05 + s * 1.9, 0.04], { tiles: tileLayer("sail"), light: BRIGHT });
    }
}

function addSmoke(out: QuadWriter, [x, y, z]: Vec3, time: number, strength: number) {
    for (let i = 0; i < 6; i++) {
        const age = (time * 0.22 + i / 6) % 1;
        const size = (0.16 + age * 0.34) * (1 - smooth((age - 0.7) / 0.3)) * strength;
        if (size < 0.02) continue;
        const puff = standing([x + age * 1.6 + Math.sin(i * 9 + age * 5) * 0.25, y + age * 5.5, z - age * 0.8], age * 1.4 + i);
        addBox(out, puff, [-size, -size, -size], [size, size, size], { tiles: tileLayer("smoke"), light: BRIGHT });
    }
}

function addPetals(out: QuadWriter, time: number) {
    for (let i = 0; i < 26; i++) {
        const seed = Math.sin(i * 127.1) * 43758.5453;
        const spread = seed - Math.floor(seed);
        const age = (time * (0.07 + spread * 0.04) + i * 0.137) % 1;
        const angle = i * 2.4;
        const r = 1.5 + spread * 4 + age * 2.4;
        const petal = jointX(standing([PLAZA.x + 0.5 + Math.cos(angle) * r + age * 2, GROUND + 7.5 - age * 7.4, PLAZA.z + 0.5 + Math.sin(angle) * r + Math.sin(age * 14 + i) * 0.5], age * 9 + i), [0, 0, 0], age * 12 + i);
        const size = 0.09 * (1 - smooth((age - 0.92) / 0.08));
        addBox(out, petal, [-size, -0.012, -size], [size, 0.012, size], { tiles: tileLayer("leaves_cherry"), light: BRIGHT, glow: 0.12 });
    }
}

const LAUNCH_EVERY = 3.1;
const SPARKS = 46;

/** Rockets that climb, then burst into a ball of glowing blocks in two of the gradient's colours. */
function addFireworks(out: QuadWriter, time: number, party: number) {
    FIREWORK_SPOTS.forEach((spot, s) => {
        const t = time / LAUNCH_EVERY + s * 0.31;
        const launch = Math.floor(t);
        const age = (t - launch) * LAUNCH_EVERY;
        const roll = Math.abs(Math.sin(launch * 78.233 + s * 12.9898) * 43758.5453) % 1;
        const centre: Vec3 = [spot[0] + (roll - 0.5) * 9, spot[1] + (((roll * 7) % 1) - 0.5) * 7, spot[2] + (((roll * 13) % 1) - 0.5) * 9];
        const colour = Math.floor(roll * 8);

        if (age < 0.75) {
            const climb = age / 0.75;
            const y = mix(GROUND + 6, centre[1], 1 - (1 - climb) ** 2);
            addBox(out, standing([centre[0], y, centre[2]]), [-0.1 * party, -0.6 * party, -0.1 * party], [0.1 * party, 0.2, 0.1 * party], { tiles: tileLayer("ember"), light: BRIGHT, glow: 1 });
            return;
        }
        const burst = (age - 0.75) / (LAUNCH_EVERY - 0.75);
        const reach = (1 - (1 - burst) ** 4) * (5.4 + roll * 2.6);
        const size = 0.24 * (1 - burst) ** 1.2 * party;
        if (size < 0.02) return;
        for (let i = 0; i < SPARKS; i++) {
            // Evenly spread over a ball, by the golden angle.
            const height = 1 - (2 * (i + 0.5)) / SPARKS;
            const ring = Math.sqrt(1 - height * height);
            const angle = i * 2.39996 + roll * TAU;
            const spark = standing([centre[0] + Math.cos(angle) * ring * reach, centre[1] + height * reach - burst * burst * 3.4, centre[2] + Math.sin(angle) * ring * reach], angle);
            addBox(out, spark, [-size, -size, -size], [size, size, size], { tiles: tileLayer(`pastel_${(colour + (i % 2) * 3) % PASTELS.length}`), light: BRIGHT, glow: 1 });
        }
    });
}

/** The thin black frame the game draws around the block you point at. */
function addOutline(out: QuadWriter, [x, y, z]: Cell) {
    const pose = standing([x, y, z]);
    const [low, high, w] = [-0.012, 1.012, 0.028];
    const paint: Paint = { tiles: 0, light: BRIGHT, ink: true };
    for (const a of [low, high - w]) {
        for (const b of [low, high - w]) {
            addBox(out, pose, [low, a, b], [high, a + w, b + w], paint);
            addBox(out, pose, [a, low, b], [a + w, high, b + w], paint);
            addBox(out, pose, [a, b, low], [a + w, b + w, high], paint);
        }
    }
}

export interface ActorScene {
    time: number;
    light: TownLight;
    /** People and dogs appear once the town has loaded in, 0 to 1. */
    presence: number;
    /** Set while the empty plot is on screen: how far the housewarming is, 0 to 1. */
    housewarming: number | null;
    /** Which way people look when they face the camera, in degrees. */
    facing: number;
    /** How big the fireworks are, 0 to 1. */
    party: number;
    outline: Cell | null;
}

/** Everything in the town that moves, rebuilt every frame. */
export function writeActors(out: QuadWriter, { time, light, presence, housewarming, facing, party, outline }: ActorScene) {
    out.reset();
    if (presence > 0.02) {
        addWindmillSails(out, time);
        for (const chimney of CHIMNEYS) addSmoke(out, chimney, time, presence);
        addPetals(out, time);
        if (housewarming === null) {
            NEIGHBOURS.forEach((neighbour, i) => addNeighbour(out, neighbour, i, time, light));
            DOGS.forEach((dog, i) => addDog(out, dog.at[0], dog.at[1], dog.facing, time, i, light));
        } else {
            addHousewarming(out, housewarming, (facing * Math.PI) / 180, time, light);
            addSmoke(out, YOUR_CHIMNEY, time, smooth((housewarming - 0.8) * 8));
        }
    }
    if (party > 0.02) addFireworks(out, time, party);
    if (outline) addOutline(out, outline);
}

interface Cloud {
    x: number;
    y: number;
    z: number;
    size: number;
    speed: number;
    /** Drifts where the name stands, so it stays away until the name has gone. */
    high?: boolean;
}

/** Behind and below the island, never in front of the town. */
const CLOUDS: Cloud[] = [
    { x: -34, y: 47, z: 2, size: 1.2, speed: 0.5, high: true },
    { x: 10, y: 50, z: -40, size: 1.3, speed: 0.4, high: true },
    { x: 66, y: 46, z: -34, size: 1, speed: 0.55, high: true },
    { x: -52, y: 24, z: 22, size: 1, speed: 0.45 },
    { x: 96, y: 22, z: -36, size: 1.2, speed: 0.5 },
    { x: -14, y: 6, z: 74, size: 1.1, speed: 0.6 },
    { x: 70, y: 4, z: -2, size: 1.2, speed: 0.55 },
    { x: 16, y: 1, z: 46, size: 1.4, speed: 0.5 },
];
const CLOUD_BLOCKS: [Vec3, Vec3][] = [
    [[-7, 0, -4], [7, 2.2, 4]],
    [[-3, 0.1, -7], [5, 2.1, 6]],
    [[-4, 2, -2.5], [3.5, 4, 2.5]],
];

/** Flat, square clouds that drift across along the screen and start again on the other side. */
export function writeClouds(out: QuadWriter, time: number, amount: number, highAmount: number) {
    out.reset();
    const layer = tileLayer("cloud");
    for (const { x, y, z, size, speed, high } of CLOUDS) {
        const shown = high ? amount * highAmount : amount;
        if (shown < 0.02) continue;
        const drift = (((time * speed) % 160) + 160) % 160;
        // Across the screen is +x and -z, so clouds never drift into the town.
        const across = drift > 80 ? drift - 160 : drift;
        const fade = smooth((80 - Math.abs(across)) / 14) * size * shown;
        const pose = standing([x + across * 0.7, y, z - across * 0.7]);
        for (const [from, to] of CLOUD_BLOCKS) addBox(out, pose, from.map((v) => v * fade) as Vec3, to.map((v) => v * fade) as Vec3, { tiles: layer, light: [1, 0.8, 0], glow: 0.05 });
    }
}
