import { Link } from "@tanstack/react-router";

import { BlockButton } from "@/components/features/landing-page/block-button.tsx";
import { Hotbar } from "@/components/features/landing-page/town/hotbar.tsx";
import { useOnlinePlayers } from "@/hooks/use-players.ts";

function onlineLine(count: number): string {
    return count === 1 ? "1 player is on right now. They could use some company." : `${count} players are on right now.`;
}

/** Who is on the server, when anybody is. */
function OnlineNow() {
    const { members } = useOnlinePlayers();
    if (members.length === 0) return null;
    return (
        <p className="flex items-center gap-2.5 text-[14px] text-white/90 md:text-[15px] short:hidden">
            <span aria-hidden className="size-2 bg-[#7dff8a] shadow-[0_0_10px_#7dff8a]" />
            {onlineLine(members.length)}
        </p>
    );
}

interface HeroProps {
    /** Set for members, who are home already. */
    memberName?: string;
}

/** The first screen: the town at dawn, what Everthorn is, and the way in. */
function Hero({ memberName }: HeroProps) {
    return (
        <section data-slot="hero" data-shot="hero" className="relative flex h-svh flex-col justify-end px-5 pb-5 wide:px-10 wide:pb-9 short:px-5 short:pb-5">
            {/* Dark behind the text. It reaches past the section, so scrolling on never shows where it stops. */}
            <div aria-hidden className="absolute inset-x-0 -bottom-[34svh] h-[100svh] bg-[linear-gradient(to_top,transparent,rgba(30,16,58,0.94)_34%,rgba(30,16,58,0.94)_68%,transparent)] wide:-bottom-[54svh] wide:h-[114svh] wide:bg-[radial-gradient(ellipse_56%_46.5%_at_0%_52.6%,rgba(30,16,58,0.9)_20%,transparent)] wide:max-lg:-bottom-[74svh] wide:max-lg:h-[144svh] wide:max-lg:bg-[radial-gradient(ellipse_92%_48%_at_0%_48.6%,rgba(30,16,58,0.92)_45%,transparent)]" />
            <div className="relative flex flex-col gap-5 wide:lg:flex-row wide:lg:items-end wide:lg:justify-between">
                <div className="pointer-events-auto max-w-[30rem] space-y-4 text-white short:space-y-2.5 [text-shadow:0_1px_12px_rgba(20,12,40,0.7)]">
                    <p className="font-minecraft-seven text-[23px] leading-[1.15] md:text-[30px] short:text-[20px]">
                        {memberName ? (
                            <>Welcome home, {memberName}. Everything's where you left it.</>
                        ) : (
                            <>
                                You'll join for the Minecraft. <br />
                                You'll stay for the people.
                            </>
                        )}
                    </p>
                    <p className="max-w-[27rem] text-[16px] leading-relaxed text-white/90 md:text-[17px] short:text-[14px] short:leading-snug">
                        Everthorn is a survival community on Minecraft Bedrock. We've been building together for seven years, and there's
                        always room for one more house.
                    </p>
                    <div className="flex flex-wrap gap-3 pt-1 [text-shadow:none]">
                        {memberName ? (
                            <BlockButton asChild tone="pastel">
                                <Link to="/map">Open the world map</Link>
                            </BlockButton>
                        ) : (
                            <>
                                <BlockButton asChild tone="pastel">
                                    <Link to="/apply">Apply to join</Link>
                                </BlockButton>
                                <BlockButton asChild>
                                    <Link to="/map">World map</Link>
                                </BlockButton>
                            </>
                        )}
                    </div>
                    <OnlineNow />
                </div>
                {/* On short screens it moves beside the buttons. */}
                <Hotbar className="short:absolute short:right-0 short:bottom-0 short:max-[600px]:hidden" />
            </div>
        </section>
    );
}

export { Hero };
