import type { ShotName } from "@/components/features/landing-page/config/town-shots.ts";
import { TooltipPanel } from "@/components/features/landing-page/tooltip-panel.tsx";
import { cn } from "@/lib/utils.ts";

interface ChapterProps {
    /** Where the camera stands while this chapter is on screen. */
    shot: ShotName;
    title: string;
    /** Which side the text is on, on wide screens. On phones it is below the subject. */
    side?: "left" | "right";
    className?: string;
    children: React.ReactNode;
}

/** One stop of the tour: the camera moves, and a panel of text passes by. */
function Chapter({ shot, title, side = "left", className, children }: ChapterProps) {
    return (
        <section data-slot="chapter" data-shot={shot} className={cn("py-[20svh]", className)}>
            <div className={cn("flex min-h-svh items-end px-4 pb-5 wide:items-center wide:px-[6vw] wide:pb-0 short:px-5 short:pt-[calc(var(--navbar-height)+0.75rem)] short:pb-3", side === "right" && "wide:justify-end")}>
                <TooltipPanel className="pointer-events-auto w-full space-y-4 wide:w-[30rem] wide:max-w-[46vw] short:max-w-[54vw] short:space-y-2.5">
                    <h2 className="font-minecraft-ten text-[30px] leading-[1.05] text-balance md:text-[42px] short:text-[24px]">{title}</h2>
                    {children}
                </TooltipPanel>
            </div>
        </section>
    );
}

/** The running text of a chapter. */
function ChapterText({ children }: { children: React.ReactNode }) {
    return <p className="text-[16px] leading-relaxed text-white/85 md:text-[17px] short:text-[14px] short:leading-snug">{children}</p>;
}

export { Chapter, ChapterText };
