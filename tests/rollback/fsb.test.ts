import { describe, expect, it } from "vitest";

import { decodeFsb, encodeWav } from "@/components/features/rollback/scripts/fsb.ts";

/** Builds a one-sample FSB5 bank (version 1, mono, 44.1 kHz). */
function bank(codec: number, sampleCount: number, data: Uint8Array): Uint8Array {
    const baseSize = 0x3c;
    const headersSize = 8;
    const out = new Uint8Array(baseSize + headersSize + data.length);
    const view = new DataView(out.buffer);
    out.set([0x46, 0x53, 0x42, 0x35]);
    view.setUint32(0x04, 1, true);
    view.setInt32(0x08, 1, true);
    view.setUint32(0x0c, headersSize, true);
    view.setUint32(0x10, 0, true);
    view.setUint32(0x14, data.length, true);
    view.setUint32(0x18, codec, true);
    // Mode word: frequency index 8 (44100), mono, data offset 0.
    view.setUint32(baseSize, 8 << 1, true);
    view.setUint32(baseSize + 4, sampleCount << 2, true);
    out.set(data, baseSize + headersSize);
    return out;
}

describe("decodeFsb", () => {
    it("passes 16-bit PCM through", () => {
        const pcm = new Uint8Array(new Int16Array([100, -200, 300]).buffer);
        const [sound] = decodeFsb(bank(0x02, 3, pcm));
        expect(sound.sampleRate).toBe(44100);
        expect(sound.channels).toBe(1);
        expect([...sound.samples]).toEqual([100, -200, 300]);
    });

    it("decodes FADPCM nibbles as signed values with no prediction", () => {
        const frame = new Uint8Array(0x8c);
        // Coefficient index 0 and shift 0 for every group, history 0: each
        // output sample is just the signed nibble.
        frame[0x0c] = 0xf1; // nibbles 1 then -1
        const [sound] = decodeFsb(bank(0x10, 4, frame));
        expect([...sound.samples]).toEqual([1, -1, 0, 0]);
    });

    it("rejects banks that aren't FSB5", () => {
        expect(() => decodeFsb(new Uint8Array(64))).toThrow(/expected FSB5/);
    });
});

describe("encodeWav", () => {
    it("writes a 16-bit PCM header", () => {
        const wav = encodeWav({ sampleRate: 22050, channels: 1, samples: new Int16Array([1, 2]) });
        const view = new DataView(wav.buffer);
        expect(String.fromCharCode(...wav.subarray(0, 4))).toBe("RIFF");
        expect(view.getUint32(24, true)).toBe(22050);
        expect(view.getUint32(40, true)).toBe(4);
        expect(view.getInt16(46, true)).toBe(2);
    });
});
