import * as React from "react";

import { useHydrated } from "@/hooks/use-hydrated.ts";

interface LocalDateProps extends Omit<React.ComponentProps<"time">, "dateTime" | "children"> {
    date: Date;
    options: Intl.DateTimeFormatOptions;
    /** "en-US" writes December 31, "en-GB" 31 December. */
    locale?: string;
}

/**
 * A date or time in the visitor's time zone. The server doesn't know that time zone, so it writes the date in UTC, and
 * the browser changes it once React has taken over the page. Use it for dates on pages the server renders: a date
 * formatted in place differs between the two, and React then builds the whole page again (error #418).
 */
function LocalDate({ date, options, locale = "en-US", ...props }: LocalDateProps) {
    const timeZone = useHydrated() ? undefined : "UTC";

    return (
        // Browsers and the server can also space or join the same date differently
        <time data-slot="local-date" dateTime={date.toISOString()} suppressHydrationWarning {...props}>
            {date.toLocaleString(locale, { ...options, timeZone })}
        </time>
    );
}

export { LocalDate };
