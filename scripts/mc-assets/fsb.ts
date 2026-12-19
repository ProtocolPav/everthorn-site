/**
 * Reads FMOD sound banks (.fsb, version 5) from the Bedrock resource pack.
 *
 * Every Bedrock sound is an FSB5 bank holding one or more samples. The pack
 * encodes them as FADPCM (FMOD's ADPCM), which no browser or ffmpeg build can
 * play, so this decodes them to 16-bit PCM. Plain PCM banks are passed through.
 *
 * Layout and the FADPCM algorithm follow vgmstream's fsb5.c and fadpcm_decoder.c.
 */

interface PcmSound {
    sampleRate: number;
    channels: number;
    /** Interleaved 16-bit samples. */
    samples: Int16Array;
}

const CODEC_PCM16 = 0x02;
const CODEC_FADPCM = 0x10;

const FREQUENCIES = [4000, 8000, 11000, 11025, 16000, 22050, 24000, 32000, 44100, 48000, 96000];
const CHANNEL_COUNTS = [1, 2, 6, 8];

const CHUNK_CHANNELS = 0x01;
const CHUNK_FREQUENCY = 0x02;

const FADPCM_FRAME_BYTES = 0x8c;
const FADPCM_FRAME_SAMPLES = (FADPCM_FRAME_BYTES - 0x0c) * 2;
const FADPCM_COEFS: ReadonlyArray<readonly [number, number]> = [
    [0, 0],
    [60, 0],
    [122, 60],
    [115, 52],
    [98, 55],
    [0, 0],
    [0, 0],
    [0, 0],
];

interface SampleHeader {
    dataOffset: number;
    sampleCount: number;
    sampleRate: number;
    channels: number;
}

function clamp16(value: number): number {
    return value > 32767 ? 32767 : value < -32768 ? -32768 : value;
}

/** Decodes one mono FADPCM frame (0x8c bytes) into 256 samples. */
function decodeFadpcmFrame(frame: DataView, out: Int16Array, outOffset: number, stride: number): void {
    const coefs = frame.getUint32(0x00, true);
    const shifts = frame.getUint32(0x04, true);
    let hist1 = frame.getInt16(0x08, true);
    let hist2 = frame.getInt16(0x0a, true);
    let written = 0;

    for (let group = 0; group < 8; group++) {
        const index = ((coefs >>> (group * 4)) & 0x0f) % 0x07;
        const shift = 22 - ((shifts >>> (group * 4)) & 0x0f);
        const [coef1, coef2] = FADPCM_COEFS[index];

        for (let word = 0; word < 4; word++) {
            const nibbles = frame.getUint32(0x0c + 0x10 * group + 0x04 * word, true);
            for (let k = 0; k < 8; k++) {
                let sample = (nibbles >>> (k * 4)) & 0x0f;
                sample = (sample << 28) >> shift;
                sample = clamp16((sample - hist2 * coef2 + hist1 * coef1) >> 6);
                out[outOffset + written * stride] = sample;
                written++;
                hist2 = hist1;
                hist1 = sample;
            }
        }
    }
}

function readSampleHeaders(view: DataView, count: number, start: number, end: number): SampleHeader[] {
    const headers: SampleHeader[] = [];
    let offset = start;

    for (let i = 0; i < count; i++) {
        if (offset + 8 > end) throw new Error("FSB: sample headers end early");
        const low = view.getUint32(offset, true);
        const high = view.getUint32(offset + 4, true);
        offset += 8;

        // 64-bit mode word: bit 0 extra chunks, bits 1–4 frequency, bits 5–6
        // channels, bits 7–33 data offset / 32, bits 34–63 sample count.
        let hasChunks = (low & 0x01) !== 0;
        let sampleRate = FREQUENCIES[(low >>> 1) & 0x0f] ?? 44100;
        let channels = CHANNEL_COUNTS[(low >>> 5) & 0x03];
        const dataOffset = ((low >>> 7) | ((high & 0x03) << 25)) * 32;
        const sampleCount = high >>> 2;

        while (hasChunks) {
            if (offset + 4 > end) throw new Error("FSB: chunk header ends early");
            const chunk = view.getUint32(offset, true);
            offset += 4;
            hasChunks = (chunk & 0x01) !== 0;
            const size = (chunk >>> 1) & 0xffffff;
            const type = (chunk >>> 25) & 0x7f;
            if (offset + size > end) throw new Error("FSB: chunk runs past the sample headers");
            if (type === CHUNK_CHANNELS && size >= 1) channels = view.getUint8(offset);
            if (type === CHUNK_FREQUENCY && size >= 4) sampleRate = view.getUint32(offset, true);
            offset += size;
        }

        headers.push({ dataOffset, sampleCount, sampleRate, channels });
    }
    return headers;
}

/** Decodes every sample in an FSB5 bank. */
function decodeFsb(buffer: Uint8Array): PcmSound[] {
    const view = new DataView(buffer.buffer, buffer.byteOffset, buffer.byteLength);
    const magic = String.fromCharCode(buffer[0], buffer[1], buffer[2], buffer[3]);
    if (magic !== "FSB5") throw new Error(`FSB: expected FSB5, found "${magic}"`);

    const version = view.getUint32(0x04, true);
    const sampleTotal = view.getInt32(0x08, true);
    const headersSize = view.getUint32(0x0c, true);
    const namesSize = view.getUint32(0x10, true);
    const dataSize = view.getUint32(0x14, true);
    const codec = view.getUint32(0x18, true);
    const baseSize = version === 0 ? 0x40 : 0x3c;

    if (codec !== CODEC_FADPCM && codec !== CODEC_PCM16) {
        throw new Error(`FSB: unsupported codec 0x${codec.toString(16)}`);
    }

    const headers = readSampleHeaders(view, sampleTotal, baseSize, baseSize + headersSize);
    const dataStart = baseSize + headersSize + namesSize;

    return headers.map((header, i) => {
        const start = dataStart + header.dataOffset;
        const end = dataStart + (i + 1 < headers.length ? headers[i + 1].dataOffset : dataSize);
        if (end > buffer.length || start > end) throw new Error("FSB: sample data out of range");
        const { channels, sampleCount } = header;
        const samples = new Int16Array(sampleCount * channels);

        if (codec === CODEC_PCM16) {
            const available = Math.min(samples.length, Math.floor((end - start) / 2));
            for (let s = 0; s < available; s++) samples[s] = view.getInt16(start + s * 2, true);
        } else {
            // Channels are interleaved frame by frame.
            const decoded = new Int16Array(Math.ceil(sampleCount / FADPCM_FRAME_SAMPLES) * FADPCM_FRAME_SAMPLES * channels);
            let frameIndex = 0;
            for (let offset = start; offset + FADPCM_FRAME_BYTES * channels <= end; offset += FADPCM_FRAME_BYTES * channels) {
                const base = frameIndex * FADPCM_FRAME_SAMPLES * channels;
                if (base >= decoded.length) break;
                for (let c = 0; c < channels; c++) {
                    const frame = new DataView(buffer.buffer, buffer.byteOffset + offset + c * FADPCM_FRAME_BYTES, FADPCM_FRAME_BYTES);
                    decodeFadpcmFrame(frame, decoded, base + c, channels);
                }
                frameIndex++;
            }
            samples.set(decoded.subarray(0, samples.length));
        }

        return { sampleRate: header.sampleRate, channels, samples };
    });
}

/** Wraps PCM in a WAV container. */
function encodeWav(sound: PcmSound): Uint8Array {
    const dataBytes = sound.samples.length * 2;
    const out = new Uint8Array(44 + dataBytes);
    const view = new DataView(out.buffer);
    const writeText = (offset: number, text: string) => {
        for (let i = 0; i < text.length; i++) out[offset + i] = text.charCodeAt(i);
    };

    writeText(0, "RIFF");
    view.setUint32(4, 36 + dataBytes, true);
    writeText(8, "WAVE");
    writeText(12, "fmt ");
    view.setUint32(16, 16, true);
    view.setUint16(20, 1, true);
    view.setUint16(22, sound.channels, true);
    view.setUint32(24, sound.sampleRate, true);
    view.setUint32(28, sound.sampleRate * sound.channels * 2, true);
    view.setUint16(32, sound.channels * 2, true);
    view.setUint16(34, 16, true);
    writeText(36, "data");
    view.setUint32(40, dataBytes, true);
    for (let i = 0; i < sound.samples.length; i++) view.setInt16(44 + i * 2, sound.samples[i], true);
    return out;
}

export { decodeFsb, encodeWav };
export type { PcmSound };
