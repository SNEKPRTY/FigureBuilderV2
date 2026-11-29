// Reads a PNG picture into RGBA bytes, for the face paintings (look test 2's spec 5.4). Plain code over node's
// zlib, so the build adds no package: 8-bit greyscale, RGB, palette, grey with alpha and RGBA, not interlaced.
import { inflateSync } from 'node:zlib';

export type Picture = { width: number; height: number; data: Uint8Array }; // RGBA, top row first

const SIGNATURE = [137, 80, 78, 71, 13, 10, 26, 10];
const CHANNELS: Record<number, number> = { 0: 1, 2: 3, 3: 1, 4: 2, 6: 4 };

export function decodePng(bytes: Uint8Array): Picture {
  if (SIGNATURE.some((b, i) => bytes[i] !== b)) throw new Error('This is not a PNG picture.');
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let width = 0, height = 0, depth = 0, type = 0, interlace = 0;
  let palette: Uint8Array = new Uint8Array(0), alpha: Uint8Array = new Uint8Array(0);
  const idat: Uint8Array[] = [];
  for (let at = 8; at + 8 <= bytes.length; ) {
    const length = view.getUint32(at);
    const name = String.fromCharCode(...bytes.subarray(at + 4, at + 8));
    const body = bytes.subarray(at + 8, at + 8 + length);
    if (name === 'IHDR') {
      width = view.getUint32(at + 8);
      height = view.getUint32(at + 12);
      [depth, type] = [body[8]!, body[9]!];
      interlace = body[12]!;
    } else if (name === 'PLTE') palette = body;
    else if (name === 'tRNS') alpha = body;
    else if (name === 'IDAT') idat.push(body);
    else if (name === 'IEND') break;
    at += 12 + length;
  }
  const channels = CHANNELS[type];
  if (!width || !height || channels === undefined) throw new Error('This PNG picture has no size or an unknown colour type.');
  if (depth !== 8) throw new Error(`This PNG picture has ${depth} bits a channel; save it with 8.`);
  if (interlace) throw new Error('This PNG picture is interlaced; save it without interlacing.');

  const raw = inflateSync(Buffer.concat(idat));
  const stride = width * channels;
  if (raw.length < height * (stride + 1)) throw new Error('This PNG picture is cut short.');
  const rows = new Uint8Array(height * stride);
  for (let y = 0; y < height; y++) {
    const filter = raw[y * (stride + 1)]!;
    const line = raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1));
    const o = y * stride;
    for (let x = 0; x < stride; x++) {
      const a = x >= channels ? rows[o + x - channels]! : 0; // left
      const b = y ? rows[o - stride + x]! : 0; // up
      const c = y && x >= channels ? rows[o - stride + x - channels]! : 0; // up left
      const p = a + b - c;
      const [pa, pb, pc] = [Math.abs(p - a), Math.abs(p - b), Math.abs(p - c)];
      const guess = [0, a, b, (a + b) >> 1, pa <= pb && pa <= pc ? a : pb <= pc ? b : c][filter];
      if (guess === undefined) throw new Error(`This PNG picture has an unknown row filter ${filter}.`);
      rows[o + x] = (line[x]! + guess) & 255;
    }
  }

  const data = new Uint8Array(width * height * 4);
  for (let i = 0; i < width * height; i++) {
    const s = rows.subarray(i * channels, (i + 1) * channels);
    const px =
      type === 6 ? [s[0]!, s[1]!, s[2]!, s[3]!]
      : type === 2 ? [s[0]!, s[1]!, s[2]!, 255]
      : type === 4 ? [s[0]!, s[0]!, s[0]!, s[1]!]
      : type === 0 ? [s[0]!, s[0]!, s[0]!, 255]
      : [palette[s[0]! * 3]!, palette[s[0]! * 3 + 1]!, palette[s[0]! * 3 + 2]!, alpha[s[0]!] ?? 255];
    data.set(px, i * 4);
  }
  return { width, height, data };
}
