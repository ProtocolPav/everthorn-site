/** Rollback 2026 season settings. */

const ROLLBACK_YEAR = 2026;

/** When players can open their Rollback (UTC). Community Managers can preview earlier. */
const ROLLBACK_OPENS_AT = Date.parse("2026-12-27T00:00:00Z");

/** After this the Rollback link leaves the site, but pages keep working. */
const ROLLBACK_SEASON_ENDS_AT = Date.parse("2027-02-01T00:00:00Z");

const ROLLBACK_STAFF_ROLES = ["Community Manager", "Owner"];

function isRollbackOpen(now: number = Date.now()): boolean {
    return now >= ROLLBACK_OPENS_AT;
}

function isRollbackSeason(now: number = Date.now()): boolean {
    return now >= ROLLBACK_OPENS_AT && now < ROLLBACK_SEASON_ENDS_AT;
}

export {
    ROLLBACK_OPENS_AT,
    ROLLBACK_SEASON_ENDS_AT,
    ROLLBACK_STAFF_ROLES,
    ROLLBACK_YEAR,
    isRollbackOpen,
    isRollbackSeason,
};
