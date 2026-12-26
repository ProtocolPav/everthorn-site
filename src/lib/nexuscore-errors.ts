/** An error answer from NexusCore. A real `Error`, so error tracking and `error.message` say what went wrong. */
export class NexuscoreError extends Error {
    constructor(
        readonly status: number,
        readonly data: unknown,
    ) {
        super(getApiErrorMessage({ data }, `NexusCore answered with status ${status}`))
        this.name = 'NexuscoreError'
    }
}

/**
 * Reads the message out of an error thrown by `nexuscoreFetcher`.
 *
 * Nexuscore errors come back as `{ detail: { error, message } }`, FastAPI
 * validation errors as `{ detail: [{ msg }] }`, and plain HTTP errors as
 * `{ detail: "..." }`.
 */
export function getApiErrorMessage(error: unknown, fallback: string): string {
    if (typeof error !== 'object' || error === null) return fallback

    const detail = (error as { data?: { detail?: unknown } }).data?.detail

    if (typeof detail === 'string') return detail

    if (Array.isArray(detail)) {
        const messages = detail
            .map((item) => (item as { msg?: unknown }).msg)
            .filter((message): message is string => typeof message === 'string')
        if (messages.length > 0) return messages.join(' ')
    }

    if (typeof detail === 'object' && detail !== null) {
        const message = (detail as { message?: unknown }).message
        if (typeof message === 'string') return message
    }

    if (error instanceof Error && !(error instanceof NexuscoreError) && error.message) return error.message

    return fallback
}
