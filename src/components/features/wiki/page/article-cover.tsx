import { WikiPaperMesh } from "@/components/features/wiki/paper-mesh-gradient.tsx";
import { cn } from "@/lib/utils.ts";

interface ArticleCoverProps {
    /** Without an image the page gets a painted cover, made from its link. */
    image: string | null;
    slug: string;
    category: string;
    onError?: () => void;
}

/**
 * The cover across the top of a wiki page, running up behind the site header and
 * fading into the page. Reading and writing share it, so it stays put when one
 * turns into the other.
 */
export function ArticleCover({ image, slug, category, onError }: ArticleCoverProps) {
    return (
        <div className="relative h-[calc(25vh+var(--navbar-space))] w-full overflow-hidden md:h-[calc(35vh+var(--navbar-space))]">
            {image ? (
                // Taller than its frame by the header's height, so its middle is in the middle of what's visible.
                // Decoded with the page, or it would blink when the page is opened for writing.
                <img
                    src={image}
                    alt=""
                    decoding="sync"
                    onError={onError}
                    className="h-[calc(100%+var(--navbar-space))] w-full max-w-none object-cover"
                />
            ) : (
                <WikiPaperMesh slug={slug} category={category} />
            )}
            <div className={cn("absolute inset-0 bg-linear-to-t from-background to-transparent", image ? "via-background/50" : "via-background/30")} />
            {image && <div className="absolute inset-0 bg-linear-to-r from-background/30 to-transparent" />}
        </div>
    );
}
