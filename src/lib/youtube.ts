export interface YouTubeVideo {
    id: string;
    /** The second it starts at. */
    start: number;
}

const VIDEO_ID = /^[\w-]{11}$/;
/** What comes before the id in links such as youtube.com/shorts/<id>. */
const ID_PATHS = new Set(["embed", "live", "shorts", "v"]);

/** "90", "90s" and "1h2m3s" in seconds. */
function seconds(time: string | null): number {
    if (!time) return 0;
    if (/^\d+s?$/.test(time)) return Number.parseInt(time, 10);
    const [, h = "0", m = "0", s = "0"] = /^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s)?$/.exec(time) ?? [];
    return Number(h) * 3600 + Number(m) * 60 + Number(s);
}

/** The video a YouTube link leads to, or null when it isn't a link to a video. */
export function youtubeVideo(link: string | undefined): YouTubeVideo | null {
    const text = link?.trim() ?? "";
    if (!text || /\s/.test(text)) return null;

    let url: URL;
    try {
        url = new URL(/^https?:\/\//i.test(text) ? text : `https://${text}`);
    } catch {
        return null;
    }
    const host = url.hostname.replace(/^(www|m|music)\./, "");
    const [first = "", second = ""] = url.pathname.split("/").filter(Boolean);

    let id: string | null = null;
    if (host === "youtu.be") id = first;
    else if (host === "youtube.com" || host === "youtube-nocookie.com") {
        id = ID_PATHS.has(first) ? second : url.searchParams.get("v");
    }
    if (!id || !VIDEO_ID.test(id)) return null;
    return { id, start: seconds(url.searchParams.get("t") ?? url.searchParams.get("start")) };
}

/** One way to write the link, whatever was pasted. */
export function youtubeLink({ id, start }: YouTubeVideo): string {
    return `https://www.youtube.com/watch?v=${id}${start ? `&t=${start}` : ""}`;
}
