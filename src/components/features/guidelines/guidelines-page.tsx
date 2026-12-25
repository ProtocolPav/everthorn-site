import { ChapterBar } from "./chapter-bar";
import { Conduct } from "./chapters/conduct";
import { Essentials } from "./chapters/essentials";
import { Joining } from "./chapters/joining";
import { Projects } from "./chapters/projects";
import { ThingsToDo } from "./chapters/things-to-do";
import { Warnings } from "./chapters/warnings";
import { World } from "./chapters/world";
import { GuidelinesHero } from "./hero";
import { Road } from "./road";

/** The Guidelines page (docs/design/public.md): a panel for every chapter, with a road beside them. */
export function GuidelinesPage() {
    return (
        <main data-slot="guidelines">
            <GuidelinesHero />
            <div className="mx-auto grid max-w-[1184px] gap-x-16 px-[clamp(16px,3vw,32px)] pt-6 lg:grid-cols-[17rem_minmax(0,1fr)] lg:pt-10">
                <ChapterBar className="mb-10 lg:hidden" />
                <nav
                    aria-label="Chapters"
                    className="sticky top-[calc(var(--navbar-height)+2.5rem)] hidden self-start [--road-height:clamp(19rem,calc(100dvh-11rem),33rem)] lg:block"
                >
                    <Road />
                </nav>
                <div className="min-w-0">
                    <Essentials />
                    <Joining />
                    <Conduct />
                    <World />
                    <Projects />
                    <ThingsToDo />
                    <Warnings />
                </div>
            </div>
        </main>
    );
}
