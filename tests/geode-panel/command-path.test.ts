import { describe, expect, it } from "vitest";

import { isCommandPath } from "@/components/features/geode-panel/lib/command-path.ts";

describe("isCommandPath", () => {
    it.each([
        "/controls/command",
        "/controls/command/",
        "//controls//command",
        "/Controls/Command",
        "/controls%2Fcommand",
        "/controls/%63ommand",
        "/controls/%2563ommand",
        "/controls\\command",
        "/info/../controls/./command",
        "/info/%2e%2e/controls/command",
    ])("knows %s runs a command", (path) => {
        expect(isCommandPath(path)).toBe(true);
    });

    it.each(["/", "/controls/start", "/controls/commands", "/controls/command/extra", "/info/status", "/map/tiles/1/2.png", "/%"])(
        "leaves %s alone",
        (path) => {
            expect(isCommandPath(path)).toBe(false);
        },
    );
});
