/**
 * A small TGA decoder for the Bedrock resource pack.
 *
 * Browsers can't show .tga, and the pack ships many textures (banner patterns,
 * some mobs) only in that format. The pack uses true-colour images, either raw
 * or run-length encoded, with 24 or 32 bits per pixel; that's all this handles.
 */

interface RgbaImage {
    width: number;
    height: number;
    /** RGBA, 4 bytes per pixel, top row first. */
    data: Uint8Array;
}

const TYPE_TRUE_COLOR = 2;
const TYPE_TRUE_COLOR_RLE = 10;

function decodeTga(buffer: Uint8Array): RgbaImage {
    if (buffer.length < 18) throw new Error("TGA: file too short");

    const view = new DataView(buffer.buffer, buffer.byteOffset, buffer.byteLength);
    const idLength = buffer[0];
    const colorMapType = buffer[1];
    const imageType = buffer[2];
    const colorMapLength = view.getUint16(5, true);
    const colorMapEntryBits = buffer[7];
    const width = view.getUint16(12, true);
    const height = view.getUint16(14, true);
    const bitsPerPixel = buffer[16];
    const descriptor = buffer[17];

    if (imageType !== TYPE_TRUE_COLOR && imageType !== TYPE_TRUE_COLOR_RLE) {
        throw new Error(`TGA: unsupported image type ${imageType}`);
    }
    if (bitsPerPixel !== 24 && bitsPerPixel !== 32) {
        throw new Error(`TGA: unsupported ${bitsPerPixel} bits per pixel`);
    }

    const bytesPerPixel = bitsPerPixel / 8;
    const colorMapBytes = colorMapType === 1 ? colorMapLength * Math.ceil(colorMapEntryBits / 8) : 0;
    let offset = 18 + idLength + colorMapBytes;

    // Read every pixel into file order first, then flip into top-down order.
    const pixelCount = width * height;
    const raw = new Uint8Array(pixelCount * 4);

    function readPixel(into: number): void {
        if (offset + bytesPerPixel > buffer.length) throw new Error("TGA: pixel data ends early");
        raw[into] = buffer[offset + 2];
        raw[into + 1] = buffer[offset + 1];
        raw[into + 2] = buffer[offset];
        raw[into + 3] = bytesPerPixel === 4 ? buffer[offset + 3] : 255;
        offset += bytesPerPixel;
    }

    if (imageType === TYPE_TRUE_COLOR) {
        for (let i = 0; i < pixelCount; i++) readPixel(i * 4);
    } else {
        let i = 0;
        while (i < pixelCount) {
            if (offset >= buffer.length) throw new Error("TGA: pixel data ends early");
            const packet = buffer[offset++];
            const count = (packet & 0x7f) + 1;
            if (packet & 0x80) {
                readPixel(i * 4);
                for (let k = 1; k < count && i + k < pixelCount; k++) {
                    raw.copyWithin((i + k) * 4, i * 4, i * 4 + 4);
                }
            } else {
                for (let k = 0; k < count && i + k < pixelCount; k++) readPixel((i + k) * 4);
            }
            i += count;
        }
    }

    // Bit 5 set: rows start at the top. Bit 4 set: columns start at the right.
    const topToBottom = (descriptor & 0x20) !== 0;
    const rightToLeft = (descriptor & 0x10) !== 0;
    if (topToBottom && !rightToLeft) return { width, height, data: raw };

    const data = new Uint8Array(pixelCount * 4);
    for (let y = 0; y < height; y++) {
        const sourceY = topToBottom ? y : height - 1 - y;
        for (let x = 0; x < width; x++) {
            const sourceX = rightToLeft ? width - 1 - x : x;
            const from = (sourceY * width + sourceX) * 4;
            data.set(raw.subarray(from, from + 4), (y * width + x) * 4);
        }
    }
    return { width, height, data };
}

export { decodeTga };
export type { RgbaImage };
