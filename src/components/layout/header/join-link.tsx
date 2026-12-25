import { cn } from "@/lib/utils";
import { RainbowLink } from "../rainbow-link";

/** The way in for visitors: the one thing in the header in Everthorn's rainbow. */
export function JoinLink({ className, onClick }: { className?: string; onClick?: () => void }) {
    return (
        <RainbowLink to="/apply" onClick={onClick} className={cn("animate-in fade-in-0 motion-reduce:animate-none", className)}>
            Join Everthorn
        </RainbowLink>
    );
}
