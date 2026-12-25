import type * as React from "react";
import { useNavigate } from "@tanstack/react-router";
import { useReducedMotion } from "motion/react";

interface JumpLinkProps extends React.ComponentProps<"a"> {
    /** The id of a chapter or topic on this page. */
    to: string;
}

/** Scrolls to another part of this page, so the reader is seen walking there. */
export function JumpLink({ to, onClick, ...props }: JumpLinkProps) {
    const navigate = useNavigate();
    const reducedMotion = useReducedMotion();

    function jump(event: React.MouseEvent<HTMLAnchorElement>) {
        onClick?.(event);
        const target = document.getElementById(to);
        // A new tab or window is the browser's business
        if (!target || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        void navigate({ to: "/guidelines", hash: to, hashScrollIntoView: false, resetScroll: false });
        target.focus({ preventScroll: true });
        target.scrollIntoView({ behavior: reducedMotion ? "auto" : "smooth" });
    }

    return <a href={`#${to}`} onClick={jump} {...props} />;
}
