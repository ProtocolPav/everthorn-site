import React from "react";

/** About a screen away, so it's ready by the time it's scrolled to. */
const MARGIN = "600px";

/** Whether an element has been close to the screen, to only then load what's heavy. It stays true. */
export function useNearScreen<T extends Element>() {
    const ref = React.useRef<T>(null);
    const [isNear, setIsNear] = React.useState(false);

    React.useEffect(() => {
        if (!ref.current || isNear) return;
        const observer = new IntersectionObserver((entries) => entries.some((entry) => entry.isIntersecting) && setIsNear(true), {
            rootMargin: MARGIN,
        });
        observer.observe(ref.current);
        return () => observer.disconnect();
    }, [isNear]);

    return [ref, isNear] as const;
}
