import { BlockEdge } from "@/components/features/landing-page/block-edge.tsx";
import { BuildGallery } from "@/components/features/landing-page/build-gallery.tsx";
import { DIRT } from "@/components/features/landing-page/config/materials.ts";
import { DayTour } from "@/components/features/landing-page/day-tour.tsx";
import { Finale } from "@/components/features/landing-page/finale.tsx";
import { Hero } from "@/components/features/landing-page/hero.tsx";
import { MapSection } from "@/components/features/landing-page/map-section.tsx";
import { Postcards } from "@/components/features/landing-page/postcards.tsx";
import { Recipe } from "@/components/features/landing-page/recipe.tsx";
import { Town } from "@/components/features/landing-page/town/town.tsx";
import { useEverthornMember } from "@/hooks/use-everthorn-member.ts";

interface LandingPageProps {
    /** Something seasonal, between the postcards and how to join. */
    seasonal?: React.ReactNode;
}

/**
 * One day in Everthorn: a block town from dawn to night, then the real places,
 * the map and the events, and sunrise again on a plot of your own.
 */
function LandingPage({ seasonal }: LandingPageProps) {
    const { thornyUser } = useEverthornMember();
    const memberName = thornyUser?.whitelist ?? thornyUser?.username ?? undefined;

    return (
        <Town visitorName={memberName}>
            <div data-town-window>
                <Hero memberName={memberName} />
                <DayTour />
                <div className="h-[30svh]" />
            </div>
            <div className="pointer-events-auto relative">
                <BlockEdge side="top" className="bg-[#100c1b]" />
                <BuildGallery />
                <MapSection />
                <Postcards />
                {seasonal}
                {memberName ? null : <Recipe />}
                <BlockEdge side="bottom" style={DIRT} />
            </div>
            <div data-town-window className="pt-[50svh]">
                <Finale memberName={memberName} />
            </div>
        </Town>
    );
}

export { LandingPage };
