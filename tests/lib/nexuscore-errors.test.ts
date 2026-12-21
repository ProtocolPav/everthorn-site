import { describe, expect, it } from 'vitest'
import { getApiErrorMessage } from '@/lib/nexuscore-errors'

describe('getApiErrorMessage', () => {
    it('reads a nexuscore error', () => {
        const error = { status: 400, data: { detail: { error: 'bad_request', message: 'This quest has already ended' } } }
        expect(getApiErrorMessage(error, 'fallback')).toBe('This quest has already ended')
    })

    it('joins validation messages', () => {
        const error = { status: 422, data: { detail: [{ msg: 'limit too big' }, { msg: 'bad cursor' }] } }
        expect(getApiErrorMessage(error, 'fallback')).toBe('limit too big bad cursor')
    })

    it('reads a plain detail string', () => {
        expect(getApiErrorMessage({ status: 401, data: { detail: 'Not authenticated' } }, 'fallback')).toBe('Not authenticated')
    })

    it('falls back for anything else', () => {
        expect(getApiErrorMessage(null, 'fallback')).toBe('fallback')
        expect(getApiErrorMessage({ status: 500, data: {} }, 'fallback')).toBe('fallback')
        expect(getApiErrorMessage(new TypeError('Failed to fetch'), 'fallback')).toBe('Failed to fetch')
    })
})
