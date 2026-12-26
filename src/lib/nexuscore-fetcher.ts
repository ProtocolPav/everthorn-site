import { NexuscoreError } from './nexuscore-errors'
import { getNexuscoreToken } from './nexuscore-token'

export interface ErrorType<T> {
    status: number
    data: T
}

/**
 * The API's address. In dev, a phone opening the site by another name than localhost asks the dev server instead,
 * which passes it on (`devProxy` in vite.config.ts).
 */
function apiBaseUrl(): string {
    if (import.meta.env.DEV && typeof window !== 'undefined' && window.location.hostname !== 'localhost') {
        return '/api'
    }
    return import.meta.env.VITE_NEXUSCORE_API_URL
}

export const nexuscoreFetcher = async <T>(
    url: string,
    options?: RequestInit,
    _params?: unknown,
    signal?: AbortSignal,
): Promise<T> => {
    // Calls the server function — token never exposed to client bundle
    const token = await getNexuscoreToken()

    const baseUrl = apiBaseUrl()

    const response = await fetch(`${baseUrl}${url}`, {
        ...options,
        signal,
        headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
            ...options?.headers,
        },
    })

    if (!response.ok) {
        // A gateway in front of the API can answer with a page instead of JSON
        throw new NexuscoreError(response.status, await response.json().catch(() => null))
    }

    return response.json()
}