import { mcGround } from "@/components/features/rollback/lib/mc-assets.ts";
import { cn } from "@/lib/utils.ts";

interface SlideFrameProps extends React.ComponentProps<"div"> {
    /** A ground texture from mc-assets (e.g. "deepslate"), tiled behind the slide. */
    ground?: string;
    /** Darkening vignette over the ground, 0..1. */
    shade?: number;
    /** Plain background colour when there's no ground. */
    color?: string;
}

/**
 * The full-bleed base every slide sits in: a tiled block texture with a
 * vignette, and room at the top for the player's progress bars.
 */
function SlideFrame({ ground, shade = 0.6, color = "#221d18", className, style, children, ...props }: SlideFrameProps) {
    const texture = ground ? mcGround(ground) : null;
    return (
        <div
            data-slot="slide-frame"
            className={cn("relative size-full overflow-hidden", className)}
            style={{
                backgroundColor: color,
                backgroundImage: texture ? `url(${texture})` : undefined,
                backgroundSize: "64px 64px",
                imageRendering: "pixelated",
                ...style,
            }}
            {...props}
        >
            {texture ? (
                <div
                    aria-hidden
                    className="absolute inset-0"
                    style={{ background: `radial-gradient(ellipse at 50% 40%, rgba(0,0,0,${shade * 0.25}), rgba(0,0,0,${Math.min(0.95, shade + 0.25)}) 80%)` }}
                />
            ) : null}
            <div className="relative size-full [image-rendering:auto]">{children}</div>
        </div>
    );
}

/** Small grey caption in Minecraft Seven, used above headlines. */
function Kicker({ className, ...props }: React.ComponentProps<"p">) {
    return <p className={cn("font-minecraft-seven text-[13px] tracking-wide text-[#bdb3a0] uppercase", className)} {...props} />;
}

/** Big Minecraft Ten headline with the game's hard drop shadow. */
function Headline({ className, ...props }: React.ComponentProps<"h2">) {
    return (
        <h2
            className={cn("font-minecraft-ten text-[40px] leading-[0.95] tracking-wide text-[#F4EDDF] [text-shadow:4px_4px_0_#000]", className)}
            {...props}
        />
    );
}

/** Body copy in Minecraft Seven. */
function Body({ className, ...props }: React.ComponentProps<"p">) {
    return <p className={cn("font-minecraft-seven text-[15px] leading-[1.55] text-[#e4dccb]", className)} {...props} />;
}

export { Body, Headline, Kicker, SlideFrame };
