// The Rollback share image: a 1080×1350 PNG of a player's card, for Discord
// embeds, link previews and saving to a phone. Rendered with satori + resvg.
import { readFile } from "node:fs/promises";
import satori from "satori";

import { ROLLBACK_YEAR } from "../../config/rollback.ts";
import type { SharedRollback } from "../rollback-server.ts";
import { bannerPng, publicFile, tilePng } from "./banner-png.ts";

const WIDTH = 1080;
const HEIGHT = 1350;

const PARCHMENT = "#F4EDDF";
const GOLD = "#E3B341";
const YELLOW = "#FFFF55";
const MUTED = "#bdb3a0";

function dataUri(png: Buffer | null): string | null {
    return png ? `data:image/png;base64,${png.toString("base64")}` : null;
}

const fonts = new Map<string, Promise<Buffer>>();

/** Fonts are read once per server process. */
function font(name: string): Promise<Buffer> {
    let loaded = fonts.get(name);
    if (!loaded) {
        const path = publicFile(`fonts/${name}`);
        if (!path) return Promise.reject(new Error(`Missing font ${name}`));
        loaded = readFile(path);
        loaded.catch(() => fonts.delete(name));
        fonts.set(name, loaded);
    }
    return loaded;
}

/** The player's Minecraft head, or null if the head service doesn't answer quickly. */
async function headUri(xuid: string | null): Promise<string | null> {
    if (!xuid) return null;
    try {
        const response = await fetch(
            `https://persona-secondary.franchise.minecraft-services.net/api/v1.0/profile/xuid/${encodeURIComponent(xuid)}/image/head`,
            { signal: AbortSignal.timeout(2500) },
        );
        if (!response.ok) return null;
        const type = response.headers.get("content-type") ?? "image/png";
        if (!type.startsWith("image/")) return null;
        return `data:${type};base64,${Buffer.from(await response.arrayBuffer()).toString("base64")}`;
    } catch {
        return null;
    }
}

function Stat({ value, label }: { value: string; label: string }) {
    return (
        <div
            style={{
                display: "flex",
                flexDirection: "column",
                flex: 1,
                padding: "26px 30px",
                background: "rgba(0,0,0,0.35)",
                border: "3px solid rgba(255,255,255,0.12)",
            }}
        >
            <span style={{ fontFamily: "MinecraftTen", fontSize: 72, color: PARCHMENT, lineHeight: 1, textShadow: "5px 5px 0 #000" }}>{value}</span>
            <span style={{ fontFamily: "MinecraftSeven", fontSize: 28, color: MUTED, marginTop: 10 }}>{label}</span>
        </div>
    );
}

/** Renders a player's share card to PNG bytes. */
async function renderCardPng(card: SharedRollback): Promise<Uint8Array> {
    const [ten, seven, head] = await Promise.all([font("minecraft-ten.woff"), font("minecraft-seven.woff"), headUri(card.xuid)]);
    const tile = dataUri(tilePng("mc/grounds/deepslate_tiles.png", 8));
    const banner = dataUri(bannerPng(card.banner, 13));
    const n = (value: number) => Math.round(value).toLocaleString("en-GB");

    const svg = await satori(
        <div
            style={{
                width: WIDTH,
                height: HEIGHT,
                display: "flex",
                position: "relative",
                backgroundColor: "#1c1b20",
                backgroundImage: tile ? `url(${tile})` : undefined,
                backgroundSize: "128px 128px",
                backgroundRepeat: "repeat",
            }}
        >
            <div
                style={{
                    position: "absolute",
                    inset: 0,
                    display: "flex",
                    backgroundImage: "radial-gradient(ellipse at 50% 35%, rgba(227,179,65,0.22), rgba(0,0,0,0.85) 75%)",
                }}
            />
            <div
                style={{
                    position: "absolute",
                    left: 60,
                    right: 60,
                    top: 70,
                    bottom: 70,
                    display: "flex",
                    flexDirection: "column",
                    padding: 50,
                    backgroundColor: "rgba(34,29,24,0.92)",
                    border: `8px solid ${GOLD}`,
                    boxShadow: "0 0 0 6px #000",
                }}
            >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <div style={{ display: "flex", fontFamily: "MinecraftTen", fontSize: 54, color: PARCHMENT, textShadow: "4px 4px 0 #000" }}>
                        <span>ROLLBACK&nbsp;</span>
                        <span style={{ color: GOLD }}>{ROLLBACK_YEAR}</span>
                    </div>
                    <span style={{ fontFamily: "MinecraftTen", fontSize: 30, color: MUTED, letterSpacing: 2 }}>EVERTHORN</span>
                </div>

                <div style={{ display: "flex", marginTop: 46, gap: 44 }}>
                    {banner ? (
                        <img src={banner} width={260} height={520} style={{ boxShadow: "10px 10px 0 rgba(0,0,0,0.6)" }} />
                    ) : (
                        <div style={{ display: "flex", width: 260, height: 520, backgroundColor: "#3C44AA" }} />
                    )}
                    <div style={{ display: "flex", flexDirection: "column", flex: 1, justifyContent: "center" }}>
                        <div style={{ display: "flex", alignItems: "center", gap: 22 }}>
                            {head ? <img src={head} width={96} height={96} style={{ border: "4px solid #000" }} /> : null}
                            <span style={{ fontFamily: "MinecraftSeven", fontSize: 44, color: PARCHMENT }}>{card.gamertag}</span>
                        </div>
                        <span style={{ fontFamily: "MinecraftSeven", fontSize: 30, color: MUTED, marginTop: 30 }}>is</span>
                        <span
                            style={{
                                fontFamily: "MinecraftTen",
                                fontSize: card.title.name.length > 16 ? 70 : 84,
                                color: YELLOW,
                                lineHeight: 1,
                                marginTop: 8,
                                textShadow: "5px 5px 0 #000",
                            }}
                        >
                            {card.title.name}
                        </span>
                        <span style={{ fontFamily: "MinecraftSeven", fontSize: 30, color: PARCHMENT, marginTop: 24, lineHeight: 1.4 }}>
                            {card.title.reason}
                        </span>
                        <span style={{ fontFamily: "MinecraftSeven", fontSize: 28, color: GOLD, marginTop: 20 }}>
                            {card.title.key === "fresh_spawn"
                                ? "See you in Everthorn"
                                : card.title.rarity <= 1
                                  ? "The only one in Everthorn"
                                  : `1 of ${n(card.title.rarity)} in Everthorn`}
                        </span>
                    </div>
                </div>

                <div style={{ display: "flex", flexDirection: "column", gap: 20, marginTop: 50 }}>
                    <div style={{ display: "flex", gap: 20 }}>
                        <Stat value={n(card.hours)} label="hours played" />
                        <Stat value={n(card.blocks)} label="blocks mined" />
                    </div>
                    <div style={{ display: "flex", gap: 20 }}>
                        <Stat value={n(card.deaths)} label="deaths" />
                        <Stat value={n(card.longest_daily_streak)} label="day quest streak" />
                    </div>
                </div>

                <div style={{ display: "flex", justifyContent: "space-between", marginTop: "auto", fontFamily: "MinecraftSeven", fontSize: 26 }}>
                    <span style={{ color: MUTED }}>everthorn.net/rollback</span>
                    <span style={{ color: "#7EFC20" }}>World restored</span>
                </div>
            </div>
        </div>,
        {
            width: WIDTH,
            height: HEIGHT,
            fonts: [
                { name: "MinecraftTen", data: ten, weight: 400, style: "normal" },
                { name: "MinecraftSeven", data: seven, weight: 400, style: "normal" },
            ],
        },
    );

    const { Resvg } = await import("@resvg/resvg-js");
    return new Resvg(svg, { fitTo: { mode: "width", value: WIDTH } }).render().asPng();
}

export { renderCardPng };
