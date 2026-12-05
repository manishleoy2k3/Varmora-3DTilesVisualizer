/**
 * Zero-dependency ISO/IEC 18004 QR Code (Byte mode, EC Level L, Versions 1-6)
 * for generating scannable Dynamic 360° QR codes offline in the browser.
 */

const GF_EXP = new Uint8Array(512);
const GF_LOG = new Uint8Array(256);
(() => {
  let x = 1;
  for (let i = 0; i < 255; i++) {
    GF_EXP[i] = x;
    GF_LOG[x] = i;
    x <<= 1;
    if (x & 0x100) x ^= 0x11d;
  }
  for (let i = 255; i < 512; i++) GF_EXP[i] = GF_EXP[i - 255];
})();

function gfMul(a: number, b: number): number {
  if (a === 0 || b === 0) return 0;
  return GF_EXP[GF_LOG[a] + GF_LOG[b]];
}

function rsGeneratorPoly(ecCount: number): Uint8Array {
  let poly = new Uint8Array([1]);
  for (let i = 0; i < ecCount; i++) {
    const next = new Uint8Array(poly.length + 1);
    const factor = GF_EXP[i];
    for (let j = 0; j < poly.length; j++) {
      next[j] ^= poly[j];
      next[j + 1] ^= gfMul(poly[j], factor);
    }
    poly = next;
  }
  return poly;
}

function rsRemainder(data: Uint8Array, ecCount: number): Uint8Array {
  const gen = rsGeneratorPoly(ecCount);
  const res = new Uint8Array(data.length + ecCount);
  res.set(data);
  for (let i = 0; i < data.length; i++) {
    const coef = res[i];
    if (coef !== 0) {
      for (let j = 0; j < gen.length; j++) {
        res[i + j] ^= gfMul(gen[j], coef);
      }
    }
  }
  return res.slice(data.length);
}

// Version 1-6 Level L capacity (bytes) and EC codewords per single block
const VERSIONS: { version: number; size: number; dataBytes: number; ecBytes: number; align: number[] }[] = [
  { version: 1, size: 21, dataBytes: 19, ecBytes: 7, align: [] },
  { version: 2, size: 25, dataBytes: 34, ecBytes: 10, align: [6, 18] },
  { version: 3, size: 29, dataBytes: 55, ecBytes: 15, align: [6, 22] },
  { version: 4, size: 33, dataBytes: 80, ecBytes: 20, align: [6, 26] },
  { version: 5, size: 37, dataBytes: 108, ecBytes: 26, align: [6, 30] },
  { version: 6, size: 41, dataBytes: 136, ecBytes: 36, align: [6, 34] },
];

export function generateQrMatrix(text: string): boolean[][] {
  const bytes = new TextEncoder().encode(text);
  const spec = VERSIONS.find((v) => bytes.length + 2 <= v.dataBytes) ?? VERSIONS[VERSIONS.length - 1];
  const payload = bytes.slice(0, spec.dataBytes - 2);

  // Build bit stream: 0100 (Byte mode) + 8-bit length + payload + 0000 terminator
  const bits: number[] = [];
  const pushBits = (val: number, len: number) => {
    for (let i = len - 1; i >= 0; i--) bits.push((val >> i) & 1);
  };
  pushBits(0b0100, 4);
  pushBits(payload.length, 8);
  for (const b of payload) pushBits(b, 8);
  pushBits(0, 4);
  while (bits.length % 8 !== 0) bits.push(0);

  const data = new Uint8Array(spec.dataBytes);
  for (let i = 0; i < bits.length / 8 && i < spec.dataBytes; i++) {
    let byte = 0;
    for (let b = 0; b < 8; b++) byte = (byte << 1) | bits[i * 8 + b];
    data[i] = byte;
  }
  const padBytes = [0xec, 0x11];
  for (let i = bits.length / 8, p = 0; i < spec.dataBytes; i++, p++) {
    data[i] = padBytes[p % 2];
  }

  const ec = rsRemainder(data, spec.ecBytes);
  const allCodewords = new Uint8Array(data.length + ec.length);
  allCodewords.set(data);
  allCodewords.set(ec, data.length);

  const n = spec.size;
  const grid: (boolean | null)[][] = Array.from({ length: n }, () => Array(n).fill(null));
  const reserved: boolean[][] = Array.from({ length: n }, () => Array(n).fill(false));

  const setModule = (r: number, c: number, val: boolean, lock = true) => {
    if (r < 0 || c < 0 || r >= n || c >= n) return;
    grid[r][c] = val;
    if (lock) reserved[r][c] = true;
  };

  const drawFinder = (tr: number, tc: number) => {
    for (let r = -1; r <= 7; r++) {
      for (let c = -1; c <= 7; c++) {
        const inBounds = r >= 0 && r <= 6 && c >= 0 && c <= 6;
        const dark =
          inBounds &&
          (r === 0 || r === 6 || c === 0 || c === 6 || (r >= 2 && r <= 4 && c >= 2 && c <= 4));
        setModule(tr + r, tc + c, dark);
      }
    }
  };

  drawFinder(0, 0);
  drawFinder(0, n - 7);
  drawFinder(n - 7, 0);

  // Timing patterns
  for (let i = 8; i < n - 8; i++) {
    setModule(6, i, i % 2 === 0);
    setModule(i, 6, i % 2 === 0);
  }

  // Alignment pattern
  if (spec.align.length >= 2) {
    const ar = spec.align[1];
    const ac = spec.align[1];
    for (let r = -2; r <= 2; r++) {
      for (let c = -2; c <= 2; c++) {
        const dark = Math.abs(r) === 2 || Math.abs(c) === 2 || (r === 0 && c === 0);
        setModule(ar + r, ac + c, dark);
      }
    }
  }

  // Reserve format info + dark module
  setModule(n - 8, 8, true);
  for (let i = 0; i < 9; i++) {
    if (!reserved[8][i]) reserved[8][i] = true;
    if (!reserved[i][8]) reserved[i][8] = true;
  }
  for (let i = n - 8; i < n; i++) {
    if (!reserved[8][i]) reserved[8][i] = true;
    if (!reserved[i][8]) reserved[i][8] = true;
  }

  // Place data bits (mask 0: (r + c) % 2 === 0)
  let bitIdx = 0;
  const totalBits = allCodewords.length * 8;
  let dirUp = true;
  for (let col = n - 1; col > 0; col -= 2) {
    if (col === 6) col--;
    for (let step = 0; step < n; step++) {
      const r = dirUp ? n - 1 - step : step;
      for (const c of [col, col - 1]) {
        if (!reserved[r][c]) {
          let bit = false;
          if (bitIdx < totalBits) {
            const byte = allCodewords[bitIdx >> 3];
            bit = Boolean((byte >> (7 - (bitIdx & 7))) & 1);
            bitIdx++;
          }
          const masked = (r + c) % 2 === 0 ? !bit : bit;
          grid[r][c] = masked;
        }
      }
    }
    dirUp = !dirUp;
  }

  // Format info for EC Level L (01) + Mask 0 (000) -> BCH encoded 15-bit: 0x77C4 (111011111000100)
  const formatBits = 0x77c4;
  for (let i = 0; i < 15; i++) {
    const bit = Boolean((formatBits >> (14 - i)) & 1);
    if (i < 6) grid[8][i] = bit;
    else if (i < 8) grid[8][i + 1] = bit;
    else grid[8][n - 15 + i] = bit;

    if (i < 8) grid[n - 1 - i][8] = bit;
    else if (i < 9) grid[15 - i][8] = bit;
    else grid[14 - i][8] = bit;
  }

  return grid.map((row) => row.map((cell) => Boolean(cell)));
}
