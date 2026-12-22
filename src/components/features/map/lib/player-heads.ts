const SKIN_BASE = "https://persona-secondary.franchise.minecraft-services.net/api/v1.0/profile/xuid";

// Kept, so a player without a skin isn't looked up again on every render
const heads = new Map<string, Promise<string | null>>();

/** The picture of a player's head, or `null` when they have no skin to show. */
export function findPlayerHead(xuid: string): Promise<string | null> {
    let head = heads.get(xuid);
    if (!head) {
        head = new Promise((resolve) => {
            const avatar = new Image();
            avatar.onload = () => resolve(`${SKIN_BASE}/${xuid}/image/head`);
            avatar.onerror = () => resolve(null);
            avatar.src = `${SKIN_BASE}/${xuid}/image/avatar`;
        });
        heads.set(xuid, head);
    }
    return head;
}
