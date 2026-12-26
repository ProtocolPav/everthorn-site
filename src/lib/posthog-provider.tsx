import * as React from 'react'
import posthog, { type CaptureResult } from 'posthog-js'
import {authClient} from "@/lib/auth-client.ts";

/**
 * Browser messages that aren't errors in the site: a ResizeObserver that needed another frame, and "Script error.",
 * which browsers only report for scripts from another site, such as an extension or an ad blocker, without any details.
 */
const NOISE = /^(ResizeObserver loop|Script error\.?$)/

/** Leaves the noise above out of error tracking. */
export function dropNoise(event: CaptureResult | null): CaptureResult | null {
    if (event?.event !== '$exception') return event

    const exceptions: { value?: string }[] = event.properties.$exception_list ?? []
    const isNoise = exceptions.length > 0 && exceptions.every(({ value }) => NOISE.test(value ?? ''))
    return isNoise ? null : event
}

export function PostHogProvider({ children }: { children: React.ReactNode }) {
    React.useEffect(() => {
        posthog.init(import.meta.env.VITE_PUBLIC_POSTHOG_KEY, {
            api_host: import.meta.env.VITE_PUBLIC_POSTHOG_HOST,
            // The default puts scripts in <body> while React is still hydrating it. React then finds HTML the server
            // didn't send, throws the page away and builds it again (error #418).
            external_scripts_inject_target: 'head',
            before_send: dropNoise,
        })
    }, [])

    return <>{children}</>
}

export function PostHogAuthSync() {
    const { data: session, isPending } = authClient.useSession()
    const identifiedIdRef = React.useRef<string | null>(null)

    React.useEffect(() => {
        if (isPending) return

        const user = session?.user

        if (!user) {
            identifiedIdRef.current = null
            posthog.reset()
            return
        }

        if (identifiedIdRef.current === user.id) return

        posthog.identify(user.id, {
            username: user.username,
        })

        identifiedIdRef.current = user.id
    }, [isPending, session?.user?.id, session?.user?.email, session?.user?.name])

    return null
}
