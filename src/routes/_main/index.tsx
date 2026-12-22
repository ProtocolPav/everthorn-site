import { createFileRoute } from "@tanstack/react-router";

import { LandingPage } from "@/components/features/landing-page/landing-page.tsx";
import { RollbackSection } from "@/components/features/rollback/landing-section.tsx";

export const Route = createFileRoute("/_main/")({
    component: HomePage,
});

function HomePage() {
    return (
        <LandingPage
            seasonal={
                <div className="bg-background py-[10svh] empty:hidden">
                    <RollbackSection />
                </div>
            }
        />
    );
}
