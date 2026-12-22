import { describe, expect, it } from 'vitest'
import { POSTCARDS } from '@/components/features/landing-page/config/postcards.ts'
import { INGREDIENTS } from '@/components/features/landing-page/config/recipe.ts'
import { coverCrop } from '@/components/features/landing-page/lib/chunk-loader.ts'
import { eventOnShow } from '@/components/features/landing-page/lib/event-on-show.ts'
import { events } from '@/config/events.ts'

function event(name: string, from: string, to: string, hidden = false) {
    return { name, startTime: new Date(from), endTime: new Date(to), hidden }
}

describe('eventOnShow', () => {
    const list = [event('later', '2026-05-01', '2026-05-02'), event('next', '2026-03-01', '2026-03-05'), event('past', '2026-01-01', '2026-01-02')]

    it('shows the event that is on', () => {
        expect(eventOnShow(list, new Date('2026-03-02'))).toMatchObject({ event: { name: 'next' }, isOn: true })
    })

    it('shows the next one when nothing is on', () => {
        expect(eventOnShow(list, new Date('2026-02-01'))).toMatchObject({ event: { name: 'next' }, isOn: false })
    })

    it('shows nothing when everything is over or hidden', () => {
        expect(eventOnShow(list, new Date('2027-01-01'))).toBeNull()
        expect(eventOnShow([event('secret', '2026-03-01', '2026-03-05', true)], new Date('2026-03-02'))).toBeNull()
    })
})

describe('coverCrop', () => {
    it('fills the box from the middle of the picture', () => {
        expect(coverCrop({ width: 200, height: 100 }, { width: 50, height: 50 })).toEqual({ x: 50, y: 0, width: 100, height: 100 })
        expect(coverCrop({ width: 100, height: 200 }, { width: 100, height: 50 })).toEqual({ x: 0, y: 75, width: 100, height: 50 })
    })
})

describe('content', () => {
    it('links every postcard to an event that exists', () => {
        for (const postcard of POSTCARDS) expect(events.map(({ slug }) => slug)).toContain(postcard.event)
    })

    it('gives every ingredient its own slot and a square picture', () => {
        expect(new Set(INGREDIENTS.map(({ cell }) => cell)).size).toBe(INGREDIENTS.length)
        for (const { picture } of INGREDIENTS) {
            if (picture === 'grass') continue
            expect(picture.rows).toHaveLength(12)
            for (const row of picture.rows) expect(row).toHaveLength(12)
        }
    })
})
