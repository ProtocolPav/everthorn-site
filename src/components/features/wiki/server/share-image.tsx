// The picture in the preview of a shared wiki page that has no cover: the
// page's own paper, with its name and summary. Rendered with satori + resvg.
import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { PNG } from "pngjs";
import satori from "satori";

import { paperParams, renderPaper } from "@/components/features/wiki/lib/paper-cover.ts";
import { SHARE_IMAGE, type WikiShareInfo } from "@/components/features/wiki/lib/share-tags.ts";

const { width: WIDTH, height: HEIGHT } = SHARE_IMAGE;

const fonts = new Map<string, Promise<Buffer>>();

/** Fonts are read once per server process. */
function font(file: string): Promise<Buffer> {
    let loaded = fonts.get(file);
    if (!loaded) {
        const root = [".output/public", "public"].find((folder) => existsSync(join(process.cwd(), folder, "fonts", file)));
        loaded = readFile(join(process.cwd(), root ?? "public", "fonts", file));
        loaded.catch(() => fonts.delete(file));
        fonts.set(file, loaded);
    }
    return loaded;
}

/** The paper the site itself shows on this page, as a data URL. */
function paper(slug: string, category: string): string {
    const png = new PNG({ width: WIDTH, height: HEIGHT });
    png.data = Buffer.from(renderPaper(paperParams(slug, category), WIDTH, HEIGHT).buffer);
    return `data:image/png;base64,${PNG.sync.write(png, { deflateLevel: 1 }).toString("base64")}`;
}

function titleSize(title: string): number {
    if (title.length <= 16) return 112;
    if (title.length <= 34) return 84;
    return 64;
}

/** Draws the share picture of a wiki page as PNG bytes. */
export async function renderShareImage(slug: string, info: WikiShareInfo): Promise<Uint8Array> {
    const [ten, seven] = await Promise.all([font("minecraft-ten.woff"), font("minecraft-seven.woff")]);
    const summary = info.summary?.trim();

    const svg = await satori(
        <div style={{ width: WIDTH, height: HEIGHT, display: "flex", position: "relative" }}>
            <img src={paper(slug, info.category)} width={WIDTH} height={HEIGHT} style={{ position: "absolute", top: 0, left: 0 }} />
            <div
                style={{
                    position: "absolute",
                    top: 0,
                    left: 0,
                    width: WIDTH,
                    height: HEIGHT,
                    display: "flex",
                    backgroundImage: "linear-gradient(to top, rgba(0,0,0,0.9) 0%, rgba(0,0,0,0.65) 55%, rgba(0,0,0,0.1) 100%)",
                }}
            />
            <div
                style={{
                    position: "absolute",
                    left: 64,
                    right: 64,
                    bottom: 56,
                    display: "flex",
                    flexDirection: "column",
                    color: "#fff",
                }}
            >
                <div
                    style={{
                        display: "block",
                        lineClamp: 2,
                        fontFamily: "MinecraftTen",
                        fontSize: titleSize(info.title),
                        lineHeight: 1.05,
                        textShadow: "0 5px 0 rgba(0,0,0,0.7)",
                    }}
                >
                    {info.title}
                </div>
                {summary ? (
                    <div
                        style={{
                            display: "block",
                            lineClamp: 2,
                            marginTop: 24,
                            fontFamily: "MinecraftSeven",
                            fontSize: 34,
                            lineHeight: 1.35,
                            color: "rgba(255,255,255,0.85)",
                        }}
                    >
                        {summary}
                    </div>
                ) : null}
                <div style={{ display: "flex", marginTop: 32, fontFamily: "MinecraftSeven", fontSize: 26, color: "#e8a062" }}>
                    Everthorn Chronicles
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
    return new Resvg(svg).render().asPng();
}
