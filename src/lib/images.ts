import { PresignInContentType } from "@/api/nexuscore/model";

/** The image types the storage takes. */
export const IMAGE_TYPES: string[] = Object.values(PresignInContentType);

/** Why a pasted link can't be an image, before trying to load it. */
export function imageLinkProblem(link: string): string | null {
    if (!URL.canParse(link)) return "That isn't a link. It should start with https://";
    if (new URL(link).protocol !== "https:") return "The link has to start with https://";
    return null;
}

export const NOT_AN_IMAGE_LINK = "That link doesn't lead to an image. Right-click the picture itself and choose “Copy image address”.";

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

const ENDINGS: Record<string, string> = { "image/png": "png", "image/jpeg": "jpg", "image/webp": "webp", "image/gif": "gif" };

/** A name for an uploaded image that the storage takes: it refuses brackets, accents and names without an ending. */
export function uploadName(file: Pick<File, "name" | "type">): string {
    const [, name, ending] = /^(.*?)(?:\.([A-Za-z0-9]+))?$/s.exec(file.name)!;
    const plain = name
        .normalize("NFKD")
        .replace(/\p{M}/gu, "")
        .replace(/[^A-Za-z0-9_-]+/g, "-")
        .replace(/^-+|-+$/g, "")
        .slice(0, 100);
    return `${plain || "image"}.${ENDINGS[file.type] ?? ending ?? "bin"}`;
}

export const isImageType = (file: File) => IMAGE_TYPES.includes(file.type);

/** What to say about a file that didn't upload. */
export function uploadProblem(file: File): string {
    return isImageType(file)
        ? `${file.name} didn't upload. Check your connection and try again.`
        : `${file.name} can't be uploaded. Use a PNG, JPG, WebP or GIF image.`;
}
