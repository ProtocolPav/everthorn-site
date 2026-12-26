import { describe, expect, it } from 'vitest'
import type { CaptureResult } from 'posthog-js'
import { dropNoise } from '@/lib/posthog-provider'

function exception(...values: string[]): CaptureResult {
    return { uuid: '1', event: '$exception', properties: { $exception_list: values.map((value) => ({ type: 'Error', value })) } }
}

describe('dropNoise', () => {
    it('drops browser messages that are not errors in the site', () => {
        expect(dropNoise(exception('ResizeObserver loop completed with undelivered notifications.'))).toBeNull()
        expect(dropNoise(exception('Script error.'))).toBeNull()
    })

    it('keeps real errors and every other event', () => {
        const error = exception("Cannot read properties of undefined (reading 'toLowerCase')")
        const mixed = exception('Script error.', 'Failed to fetch')
        const pageview: CaptureResult = { uuid: '2', event: '$pageview', properties: {} }
        expect(dropNoise(error)).toBe(error)
        expect(dropNoise(mixed)).toBe(mixed)
        expect(dropNoise(pageview)).toBe(pageview)
    })
})
