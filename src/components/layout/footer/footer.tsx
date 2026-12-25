import * as React from "react";
import { Link } from "@tanstack/react-router";
import { DiceFiveIcon, DownloadSimpleIcon, YoutubeLogoIcon } from "@phosphor-icons/react";

import { events } from "@/config/events.ts";
import { navigationItems } from "@/config/navigation.ts";
import { useEverthornMember } from "@/hooks/use-everthorn-member.ts";
import { useNow } from "@/hooks/use-now.ts";
import { isEventLive } from "@/lib/events.ts";
import { cn } from "@/lib/utils";
import { LiveDot } from "../header/live-dot";
import { RainbowLink } from "../rainbow-link";
import { FooterLink } from "./footer-link";
import { Garden } from "./garden";
import { Thorny } from "./thorny";

const CONTAINER = "mx-auto max-w-[1184px] px-[clamp(16px,3vw,32px)]";
const LEGAL_LINK = "rounded-sm py-2.5 outline-none transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-foreground/70";

function KofiIcon() {
    return <img src="https://cdn.everthorn.net/img/kofi_symbol.svg" alt="" className="size-5 max-w-none" />;
}

function LinkColumn({ title, children }: { title: string; children: React.ReactNode }) {
    const titleId = React.useId();
    return (
        <nav aria-labelledby={titleId}>
            <h2 id={titleId} data-keep-clear="text" className="mb-2 text-sm text-muted-foreground">
                {title}
            </h2>
            <ul>{children}</ul>
        </nav>
    );
}

/** Thorny and one thing to do: visitors are invited to join, members to feed Thorny. */
function Invitation({
    isMember,
    isReaching,
    onReach,
}: {
    isMember: boolean;
    /** Someone points at Thorny or the button. */
    isReaching: boolean;
    onReach: (isReaching: boolean) => void;
}) {
    const reach = { onPointerEnter: () => onReach(true), onPointerLeave: () => onReach(false) };
    const button = {
        ...reach,
        onFocus: () => onReach(true),
        onBlur: () => onReach(false),
        "data-keep-clear": "box",
        className: "col-span-2 mt-3.5 h-13.75 text-[17px] md:col-span-1 md:col-start-2 md:mt-5 md:mb-5.5 md:h-12.25 md:justify-self-start md:text-base",
    };

    return (
        <div data-slot="invitation" className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-3 md:grid-rows-[1fr_auto] md:items-end md:gap-x-6">
            <Thorny
                {...reach}
                data-keep-clear="box"
                canBeHungry={isMember}
                isReaching={isReaching}
                className="-mt-3 -ml-1.5 h-33 w-30 md:row-span-2 md:-mt-6 md:-ml-5.5 md:h-66 md:w-60"
            />
            <div className="text-balance">
                <p data-keep-clear="text" className="max-w-[9.5em] text-[25px] leading-[1.16] tracking-[-0.015em] md:text-3xl md:leading-[1.16] lg:text-[clamp(28px,3.3vw,46px)]">
                    {isMember ? "Everthorn can't exist without you." : "We'd love to have you."}
                </p>
                <p data-keep-clear="text" className="mt-2.5 max-w-[27em] text-[15px] text-muted-foreground md:text-base">
                    {isMember
                        ? "Feed Thorny on Ko-fi and help the server keep growing."
                        : "Seven years in, and there's still plenty of world left to build."}
                </p>
            </div>
            {isMember ? (
                <RainbowLink to="/support" target="_blank" rel="noreferrer" {...button}>
                    <KofiIcon />
                    Feed Thorny
                </RainbowLink>
            ) : (
                <RainbowLink to="/apply" {...button}>
                    Join Everthorn
                </RainbowLink>
            )}
        </div>
    );
}

/** The public site's footer (docs/design/public.md): the ways on, in front of an overgrown pixel garden. */
export function SiteFooter() {
    const footerRef = React.useRef<HTMLElement>(null);
    const [isReaching, setIsReaching] = React.useState(false);
    // Until this is known, everyone gets the visitor's version, which is also what the server sends
    const { isMember } = useEverthornMember();
    const now = new Date(useNow());
    const hasLiveEvent = events.some((event) => !event.hidden && isEventLive(event, now));

    return (
        <footer ref={footerRef} data-slot="site-footer" className="relative isolate mt-16 overflow-clip md:mt-22">
            <div className={cn(CONTAINER, "grid items-start gap-10 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] lg:items-center lg:gap-16")}>
                <Invitation isMember={isMember} isReaching={isReaching} onReach={setIsReaching} />

                <div className="grid grid-cols-2 gap-x-4 gap-y-7 md:gap-8">
                    <LinkColumn title="Explore">
                        {navigationItems
                            .filter((item) => item.inBar)
                            .map(({ id, href, icon: Icon, label }) => (
                                <li key={id}>
                                    <FooterLink to={href} icon={<Icon weight="fill" />}>
                                        {label}
                                        {id === "events" && hasLiveEvent && (
                                            <>
                                                <LiveDot className="ml-2.5" />
                                                <span className="sr-only">, one is on now</span>
                                            </>
                                        )}
                                    </FooterLink>
                                </li>
                            ))}
                    </LinkColumn>
                    <LinkColumn title="More">
                        <li>
                            <FooterLink to="/downloads" icon={<DownloadSimpleIcon weight="fill" />}>
                                Downloads
                            </FooterLink>
                        </li>
                        <li>
                            <FooterLink to="/wiki/random" preload={false} icon={<DiceFiveIcon weight="fill" />}>
                                Random page
                            </FooterLink>
                        </li>
                        <li>
                            <FooterLink to="/youtube" target="_blank" rel="noreferrer" icon={<YoutubeLogoIcon weight="fill" />}>
                                YouTube
                            </FooterLink>
                        </li>
                        {/* Members have the button for it */}
                        {!isMember && (
                            <li>
                                <FooterLink to="/support" target="_blank" rel="noreferrer" icon={<KofiIcon />}>
                                    Feed Thorny
                                </FooterLink>
                            </li>
                        )}
                    </LinkColumn>
                </div>
            </div>

            <div className={cn(CONTAINER, "mt-9 flex flex-wrap items-center gap-x-5.5 gap-y-1 text-[13px] text-muted-foreground md:mt-13")}>
                <span data-keep-clear="text">© {now.getFullYear()} Everthorn</span>
                <Link to="/privacy" data-keep-clear="text" className={LEGAL_LINK}>
                    Privacy
                </Link>
                <Link to="/terms" data-keep-clear="text" className={LEGAL_LINK}>
                    Terms
                </Link>
                <span data-keep-clear="text" className="w-full lg:ml-auto lg:w-auto">
                    Not an official Minecraft product. Not approved by or associated with Mojang or Microsoft.
                </span>
            </div>

            <Garden footerRef={footerRef} contentKey={isMember ? "member" : "visitor"} isCelebrating={isReaching} />
        </footer>
    );
}
