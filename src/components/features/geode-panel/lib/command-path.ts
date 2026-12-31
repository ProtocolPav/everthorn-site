/** Undoes percent-encoding, however many times it was applied. */
function decodeFully(path: string): string {
    let current = path;
    for (let i = 0; i < 5; i++) {
        try {
            const next = decodeURIComponent(current);
            if (next === current) break;
            current = next;
        } catch {
            break;
        }
    }
    return current;
}

/** Whether a path on Geode is the one that runs a console command, however it's written. */
export function isCommandPath(path: string): boolean {
    const parts: string[] = [];
    for (const part of decodeFully(path).replaceAll("\\", "/").split("/")) {
        if (part === "" || part === ".") continue;
        if (part === "..") parts.pop();
        else parts.push(part.toLowerCase());
    }
    return parts.join("/") === "controls/command";
}
