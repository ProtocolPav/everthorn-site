import { describe, expect, it } from 'vitest'
import { formatShortDuration } from '@/lib/format.ts'

describe('formatShortDuration', () => {
    it('keeps the two largest units', () => {
        expect(formatShortDuration(31 * 3600 + 13 * 60 + 12)).toBe('1d 7h')
        expect(formatShortDuration(3 * 3600 + 12 * 60 + 5)).toBe('3h 12m')
        expect(formatShortDuration(95)).toBe('1m 35s')
    })

    it('drops an empty second unit', () => {
        expect(formatShortDuration(2 * 86_400 + 30)).toBe('2d')
        expect(formatShortDuration(45)).toBe('45s')
    })

    it('shows zero as 0s', () => {
        expect(formatShortDuration(0)).toBe('0s')
    })
})
