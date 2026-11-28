// Little-endian binary writing and reading for the build's own files.
export class Writer {
  private parts: Uint8Array[] = [];
  bytes(b: Uint8Array) {
    this.parts.push(new Uint8Array(b.buffer, b.byteOffset, b.byteLength).slice());
    return this;
  }
  u32(n: number) {
    const b = new Uint8Array(4);
    new DataView(b.buffer).setUint32(0, n, true);
    return this.bytes(b);
  }
  f32(n: number) {
    const b = new Uint8Array(4);
    new DataView(b.buffer).setFloat32(0, n, true);
    return this.bytes(b);
  }
  /** A typed array, padded to 4 bytes so the next one stays aligned. */
  array(a: ArrayBufferView) {
    this.bytes(new Uint8Array(a.buffer, a.byteOffset, a.byteLength));
    const pad = (4 - (a.byteLength % 4)) % 4;
    if (pad) this.bytes(new Uint8Array(pad));
    return this;
  }
  finish(): Uint8Array {
    const out = new Uint8Array(this.parts.reduce((n, p) => n + p.length, 0));
    let o = 0;
    for (const p of this.parts) out.set(p, (o += p.length) - p.length);
    return out;
  }
}

export class Reader {
  private o = 0;
  private view: DataView;
  constructor(private buf: Uint8Array) {
    this.view = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
  }
  u32() {
    const n = this.view.getUint32(this.o, true);
    this.o += 4;
    return n;
  }
  f32() {
    const n = this.view.getFloat32(this.o, true);
    this.o += 4;
    return n;
  }
  private take(bytes: number) {
    if (this.o + bytes > this.buf.byteLength) throw new Error('The file ends early.');
    const slice = this.buf.slice(this.o, this.o + bytes);
    this.o += bytes + ((4 - (bytes % 4)) % 4);
    return slice.buffer;
  }
  f32s = (n: number) => new Float32Array(this.take(n * 4));
  u16s = (n: number) => new Uint16Array(this.take(n * 2));
  i16s = (n: number) => new Int16Array(this.take(n * 2));
  u8s = (n: number) => new Uint8Array(this.take(n));
  get done() {
    return this.o >= this.buf.byteLength;
  }
}
