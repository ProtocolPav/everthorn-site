import { describe, expect, it } from 'vitest'
import { SHOT_NAMES, SHOTS } from '@/components/features/landing-page/config/town-shots.ts'
import { houseProgress, isAtPlot, shotAt, tourPosition } from '@/components/features/landing-page/lib/shot-position.ts'

const STOPS = [0, 1000, 2000, 3000, 9000, 11_000]
const PLOT = SHOT_NAMES.indexOf('plot')
const HOME = SHOT_NAMES.indexOf('home')

describe('tourPosition', () => {
    it('counts stops, with the way between them as a fraction', () => {
        expect(tourPosition(0, STOPS)).toBe(0)
        expect(tourPosition(500, STOPS)).toBe(0.5)
        expect(tourPosition(6000, STOPS)).toBe(3.5)
    })

    it('stays at the ends of the tour', () => {
        expect(tourPosition(-50, STOPS)).toBe(0)
        expect(tourPosition(99_999, STOPS)).toBe(STOPS.length - 1)
        expect(tourPosition(300, [])).toBe(0)
    })
})

describe('shotAt', () => {
    it('rests at every stop', () => {
        SHOT_NAMES.forEach((name, i) => {
            expect(shotAt(i, false, false)).toEqual(SHOTS[name].wide)
            expect(shotAt(i, true, false)).toEqual(SHOTS[name].tall)
        })
    })

    it('cuts instead of travelling when motion is reduced', () => {
        expect(shotAt(0.4, false, true)).toEqual(SHOTS.hero.wide)
        expect(shotAt(0.6, false, true)).toEqual(SHOTS.people.wide)
    })
})

describe('houseProgress', () => {
    it('builds from the empty plot to the finished house', () => {
        expect(houseProgress(0, false)).toBe(0)
        expect(houseProgress(PLOT, false)).toBe(0)
        expect(houseProgress(PLOT + 0.5, false)).toBeGreaterThan(0.3)
        expect(houseProgress(HOME, false)).toBe(1)
    })

    it('is either empty or finished when motion is reduced', () => {
        expect(houseProgress(PLOT + 0.4, true)).toBe(0)
        expect(houseProgress(PLOT + 0.6, true)).toBe(1)
    })
})

describe('isAtPlot', () => {
    it('moves the neighbours while the town is covered', () => {
        expect(isAtPlot(SHOT_NAMES.indexOf('events'))).toBe(false)
        expect(isAtPlot(PLOT)).toBe(true)
    })
})
