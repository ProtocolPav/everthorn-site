import { describe, expect, it } from 'vitest'
import { HOTBAR, IDLE_LINE, placedLine } from '@/components/features/landing-page/config/hotbar.ts'
import { DOGS, NEIGHBOURS } from '@/components/features/landing-page/config/town-people.ts'
import { SHOTS } from '@/components/features/landing-page/config/town-shots.ts'
import { GROUND, PLOT } from '@/components/features/landing-page/config/town-spots.ts'
import { TILE_NAMES } from '@/components/features/landing-page/config/town-tiles.ts'
import { formatPlacedBlocks, parsePlacedBlocks } from '@/components/features/landing-page/lib/placed-blocks.ts'
import { AIR, blockId } from '@/components/features/landing-page/lib/town-blocks.ts'
import { cameraFor, rayThrough, toScreen } from '@/components/features/landing-page/lib/town-camera.ts'
import { castRay, cellIndex, lightTown, TownGrid } from '@/components/features/landing-page/lib/town-grid.ts'
import { planTown, planYourHouse } from '@/components/features/landing-page/lib/town-plan.ts'

describe('planTown', () => {
    const town = planTown()

    it('leaves room for your house inside the plot', () => {
        for (const { cell: [x, y, z], id } of planYourHouse()) {
            if (y < GROUND) continue
            expect(x >= PLOT.x0 - 1 && x <= PLOT.x1 + 1 && z >= PLOT.z0 - 1 && z <= PLOT.z1 + 1).toBe(true)
            expect(id).not.toBe(AIR)
        }
    })

    it('gives everybody ground to stand on', () => {
        for (const { at: [x, z] } of [...NEIGHBOURS.filter(({ height }) => !height), ...DOGS]) {
            expect(town.get(Math.floor(x), GROUND - 1, Math.floor(z))).not.toBe(AIR)
            expect(town.isSolid(Math.floor(x), GROUND, Math.floor(z))).toBe(false)
        }
    })
})

describe('castRay', () => {
    const grid = new TownGrid()
    grid.set(10, 5, 10, blockId('planks_oak'))
    const isFilled = (x: number, y: number, z: number) => grid.isSolid(x, y, z)

    it('finds the block and the empty cell in front of it', () => {
        expect(castRay([10.5, 20, 10.5], [0, -1, 0], isFilled)).toEqual({ cell: [10, 5, 10], before: [10, 6, 10] })
        expect(castRay([0.5, 5.5, 10.5], [1, 0, 0], isFilled)).toEqual({ cell: [10, 5, 10], before: [9, 5, 10] })
    })

    it('finds nothing in the sky', () => {
        expect(castRay([10.5, 20, 10.5], [0, 1, 0], isFilled)).toBeNull()
    })
})

describe('lightTown', () => {
    it('spreads a lantern one level less per block, and keeps rooms dark', () => {
        const grid = new TownGrid()
        const stone = blockId('stone')
        for (let x = 20; x <= 30; x++) for (let y = 10; y <= 14; y++) for (let z = 20; z <= 30; z++) grid.set(x, y, z, stone)
        for (let x = 21; x <= 29; x++) for (let y = 11; y <= 13; y++) for (let z = 21; z <= 29; z++) grid.set(x, y, z, AIR)
        grid.set(25, 11, 25, blockId('lantern'))
        const { sky, block } = lightTown(grid)
        expect(sky[cellIndex(25, 12, 25)]).toBe(0)
        expect(sky[cellIndex(25, 20, 25)]).toBe(15)
        expect(block[cellIndex(26, 11, 25)]).toBe(block[cellIndex(25, 11, 25)] - 1)
        expect(block[cellIndex(35, 11, 25)]).toBe(0)
    })
})

describe('camera', () => {
    it('puts what it looks at where the shot asks for it', () => {
        const shot = SHOTS.people.wide
        const [x, y] = toScreen(cameraFor(shot, 1.6), shot.target)
        expect(x).toBeCloseTo(shot.shift[0], 4)
        expect(y).toBeCloseTo(shot.shift[1], 4)
    })

    it('points at the same place it draws', () => {
        const camera = cameraFor(SHOTS.hero.wide, 1.6)
        const direction = rayThrough(camera, [0.3, -0.4])
        const far = camera.eye.map((e, i) => e + direction[i] * 150) as [number, number, number]
        const [x, y] = toScreen(camera, far)
        expect(x).toBeCloseTo(0.3, 4)
        expect(y).toBeCloseTo(-0.4, 4)
    })
})

describe('placed blocks', () => {
    it('come back the way they were saved', () => {
        const saved = '53,26,57,planks_oak;57,26,65,leaves_cherry'
        expect(formatPlacedBlocks(parsePlacedBlocks(saved))).toBe(saved)
    })

    it('skip entries that make no sense', () => {
        expect(parsePlacedBlocks('999,1,1,planks_oak;1,1,planks_oak;5,5,5,herobrine;a,b,c,brick;;').size).toBe(0)
        expect(parsePlacedBlocks(null).size).toBe(0)
    })
})

describe('hotbar', () => {
    it('only holds blocks and tiles that exist', () => {
        for (const { block, top, side } of HOTBAR) {
            expect(() => blockId(block)).not.toThrow()
            expect(TILE_NAMES).toContain(top)
            expect(TILE_NAMES).toContain(side)
        }
    })

    it('has more to say the more you build', () => {
        expect(placedLine(0)).toBe(IDLE_LINE)
        expect(placedLine(1)).not.toBe(placedLine(2))
        expect(placedLine(3)).toBe(placedLine(2))
        expect(placedLine(5000)).toBe(placedLine(50))
    })
})
