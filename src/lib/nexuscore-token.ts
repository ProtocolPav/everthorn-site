import { createServerFn } from '@tanstack/react-start'

import { isFresh, requestNexuscoreToken, type NexuscoreClientToken } from '@/lib/nexuscore-client-token.ts'

/**
 * What the pages may do. The key can also use the console command log, which only
 * the server may (`nexuscore-console.ts`), so a new scope has to be added here
 * before a page can use it.
 */
export const PAGE_SCOPES = [
    'guilds:read',
    'guilds:write',
    'guilds.members:read',
    'guilds.members:write',
    'guilds.projects:read',
    'guilds.projects:write',
    'guilds.pins:read',
    'guilds.pins:write',
    'guilds.quests:read',
    'guilds.quests:write',
    'guilds.wiki:read',
    'guilds.wiki:write',
    'events:read',
    'events:write',
    'server:read',
] as const

let cachedToken: NexuscoreClientToken | null = null

export const getNexuscoreToken = createServerFn({ method: 'GET' }).handler(async () => {
    if (!isFresh(cachedToken)) cachedToken = await requestNexuscoreToken(PAGE_SCOPES)
    return cachedToken.value
})
