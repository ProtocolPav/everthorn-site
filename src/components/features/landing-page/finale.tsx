import { Link } from "@tanstack/react-router";

import { BlockButton } from "@/components/features/landing-page/block-button.tsx";
import { Chapter, ChapterText } from "@/components/features/landing-page/chapter.tsx";

interface FinaleProps {
    /** Set for members, who have a house already. */
    memberName?: string;
}

/** Sunrise on an empty plot. The house goes up as the page scrolls, and the neighbours come round. */
function Finale({ memberName }: FinaleProps) {
    return (
        <>
            <Chapter shot="plot" title="There's an empty plot by the square">
                <ChapterText>
                    We've been around for seven years, and we plan on seven more. Whatever you build here isn't going anywhere, and neither
                    are we.
                </ChapterText>
                <ChapterText>Keep scrolling. We'll get the scaffolding.</ChapterText>
            </Chapter>
            <div className="h-[90svh]" />
            <Chapter shot="home" title={memberName ? `Good to have you, ${memberName}` : "There. You live here now."} className="py-0">
                <ChapterText>
                    {memberName
                        ? "The neighbours say hi. If you'd like to help keep the lanterns lit, you can chip in on our support page."
                        : "The roof is negotiable. The neighbours come with the house. All that's missing is you."}
                </ChapterText>
                <div className="flex flex-wrap items-center gap-4 pt-1">
                    <BlockButton asChild tone="pastel" size="lg">
                        {memberName ? <Link to="/map">Open the world map</Link> : <Link to="/apply">Apply to join</Link>}
                    </BlockButton>
                    <BlockButton asChild size="lg">
                        {memberName ? <Link to="/support">Support Everthorn</Link> : <Link to="/wiki">Read the wiki</Link>}
                    </BlockButton>
                </div>
            </Chapter>
        </>
    );
}

export { Finale };
