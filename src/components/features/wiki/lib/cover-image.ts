import { PresignInContentType } from "@/api/nexuscore/model";

/** The image types the storage takes. */
export const COVER_TYPES: string[] = Object.values(PresignInContentType);

/** Why a pasted link can't be a cover, before trying to load it. */
export function coverLinkProblem(link: string): string | null {
    if (!URL.canParse(link)) return "That isn't a link. It should start with https://";
    if (new URL(link).protocol !== "https:") return "The link has to start with https://";
    return null;
}

/** Whether a link really shows an image, and not a web page with one on it. */
export function loadsAsImage(link: string, timeout = 15_000): Promise<boolean> {
    return new Promise((resolve) => {
        const image = new Image();
        const timer = setTimeout(() => finish(false), timeout);
        const finish = (loads: boolean) => {
            clearTimeout(timer);
            image.onload = image.onerror = null;
            resolve(loads);
        };
        image.onload = () => finish(true);
        image.onerror = () => finish(false);
        image.src = link;
    });
}
