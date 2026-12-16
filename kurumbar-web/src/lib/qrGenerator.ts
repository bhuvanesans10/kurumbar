/**
 * Self-contained ISO/IEC 18004 QR Code Encoder (Byte Mode, Error Correction Level M, Versions 1-8).
 * Produces crisp, scannable QR SVG markup and SVG data URLs with zero external dependencies.
 */

interface QrVersionSpec {
  version: number;
  size: number;
  ecPerBlock: number;
  blocks: ReadonlyArray<readonly [number, number]>; // [count, dataCodewords]
  alignmentCenters: readonly number[];
}

// ISO/IEC 18004 Table 9 — Error Correction Level M (15% recovery)
const QR_SPECS_M: readonly QrVersionSpec[] = [
  { version: 1, size: 21, ecPerBlock: 10, blocks: [[1, 16]], alignmentCenters: [] },
  { version: 2, size: 25, ecPerBlock: 16, blocks: [[1, 28]], alignmentCenters: [6, 18] },
  { version: 3, size: 29, ecPerBlock: 26, blocks: [[1, 44]], alignmentCenters: [6, 22] },
  { version: 4, size: 33, ecPerBlock: 18, blocks: [[2, 32]], alignmentCenters: [6, 26] },
  { version: 5, size: 37, ecPerBlock: 24, blocks: [[2, 43]], alignmentCenters: [6, 30] },
  { version: 6, size: 41, ecPerBlock: 16, blocks: [[4, 27]], alignmentCenters: [6, 34] },
  { version: 7, size: 45, ecPerBlock: 18, blocks: [[4, 31]], alignmentCenters: [6, 22, 38] },
  { version: 8, size: 49, ecPerBlock: 22, blocks: [[2, 38], [2, 39]], alignmentCenters: [6, 24, 42] },
];

// GF(256) with primitive polynomial 0x11d (x^8 + x^4 + x^3 + x^2 + 1)
const GF_EXP = new Uint8Array(512);
const GF_LOG = new Uint8Array(256);
(() => {
  let x = 1;
  for (let i = 0; i < 255; i++) {
    GF_EXP[i] = x;
    GF_LOG[x] = i;
    x <<= 1;
    if (x & 0x100) {
      x ^= 0x11d;
    }
  }
  for (let i = 255; i < 512; i++) {
    GF_EXP[i] = GF_EXP[i - 255];
  }
})();

function gfMul(a: number, b: number): number {
  if (a === 0 || b === 0) return 0;
  return GF_EXP[GF_LOG[a] + GF_LOG[b]];
}

function rsGeneratorPoly(degree: number): Uint8Array {
  let poly = new Uint8Array([1]);
  for (let i = 0; i < degree; i++) {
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

function rsComputeEcc(data: Uint8Array, ecCount: number): Uint8Array {
  const gen = rsGeneratorPoly(ecCount);
  const rem = new Uint8Array(ecCount);
  for (let i = 0; i < data.length; i++) {
    const factor = data[i] ^ rem[0];
    rem.copyWithin(0, 1);
    rem[ecCount - 1] = 0;
    if (factor !== 0) {
      for (let j = 0; j < ecCount; j++) {
        rem[j] ^= gfMul(gen[j + 1], factor);
      }
    }
  }
  return rem;
}

function encodeFormatBits(mask: number): number {
  // Error Correction Level M = 00
  const data = (0b00 << 3) | (mask & 0x7);
  let rem = data << 10;
  const poly = 0b10100110111;
  for (let i = 14; i >= 10; i--) {
    if ((rem >> i) & 1) {
      rem ^= poly << (i - 10);
    }
  }
  return ((data << 10) | rem) ^ 0b101010000010010;
}

function encodeVersionBits(version: number): number {
  let rem = version << 12;
  const poly = 0b1111100100101;
  for (let i = 17; i >= 12; i--) {
    if ((rem >> i) & 1) {
      rem ^= poly << (i - 12);
    }
  }
  return (version << 12) | rem;
}

function totalDataCodewords(spec: QrVersionSpec): number {
  let total = 0;
  for (const [count, dc] of spec.blocks) {
    total += count * dc;
  }
  return total;
}

function buildCodewords(bytes: Uint8Array, spec: QrVersionSpec): Uint8Array {
  const totalData = totalDataCodewords(spec);
  const bits: number[] = [];
  const pushBits = (val: number, len: number) => {
    for (let i = len - 1; i >= 0; i--) {
      bits.push((val >> i) & 1);
    }
  };

  // Byte mode indicator (0100) + 8-bit character count (Versions 1-9)
  pushBits(0b0100, 4);
  pushBits(bytes.length, 8);
  for (let i = 0; i < bytes.length; i++) {
    pushBits(bytes[i], 8);
  }

  // Terminator (up to 4 zero bits)
  const totalDataBits = totalData * 8;
  const termLen = Math.min(4, totalDataBits - bits.length);
  pushBits(0, termLen);

  // Pad to byte boundary
  while (bits.length % 8 !== 0) {
    bits.push(0);
  }

  // Pad bytes alternating 0xEC, 0x11
  const dataBytes = new Uint8Array(totalData);
  for (let i = 0; i < bits.length / 8; i++) {
    let b = 0;
    for (let j = 0; j < 8; j++) {
      b = (b << 1) | bits[i * 8 + j];
    }
    dataBytes[i] = b;
  }
  const padBytes = [0xec, 0x11];
  let padIdx = 0;
  for (let i = bits.length / 8; i < totalData; i++) {
    dataBytes[i] = padBytes[padIdx % 2];
    padIdx++;
  }

  // Split into RS blocks and compute EC codewords
  const dataBlocks: Uint8Array[] = [];
  const ecBlocks: Uint8Array[] = [];
  let offset = 0;
  for (const [count, dc] of spec.blocks) {
    for (let c = 0; c < count; c++) {
      const slice = dataBytes.subarray(offset, offset + dc);
      offset += dc;
      dataBlocks.push(slice);
      ecBlocks.push(rsComputeEcc(slice, spec.ecPerBlock));
    }
  }

  // Interleave data codewords, then EC codewords
  const maxDataLen = Math.max(...dataBlocks.map((b) => b.length));
  const out: number[] = [];
  for (let i = 0; i < maxDataLen; i++) {
    for (const blk of dataBlocks) {
      if (i < blk.length) out.push(blk[i]);
    }
  }
  for (let i = 0; i < spec.ecPerBlock; i++) {
    for (const blk of ecBlocks) {
      out.push(blk[i]);
    }
  }
  return new Uint8Array(out);
}

function buildMatrix(spec: QrVersionSpec, codewords: Uint8Array): boolean[][] {
  const n = spec.size;
  const modules: boolean[][] = Array.from({ length: n }, () => Array<boolean>(n).fill(false));
  const isFunction: boolean[][] = Array.from({ length: n }, () => Array<boolean>(n).fill(false));

  const setFunction = (r: number, c: number, dark: boolean) => {
    if (r >= 0 && r < n && c >= 0 && c < n) {
      modules[r][c] = dark;
      isFunction[r][c] = true;
    }
  };

  // Finder patterns + separators
  const drawFinder = (top: number, left: number) => {
    for (let dr = -1; dr <= 7; dr++) {
      for (let dc = -1; dc <= 7; dc++) {
        const r = top + dr;
        const c = left + dc;
        if (r < 0 || r >= n || c < 0 || c >= n) continue;
        const dist = Math.max(Math.abs(dr - 3), Math.abs(dc - 3));
        const dark = dist !== 2 && dist !== 4;
        setFunction(r, c, dark);
      }
    }
  };
  drawFinder(0, 0);
  drawFinder(0, n - 7);
  drawFinder(n - 7, 0);

  // Alignment patterns
  const centers = spec.alignmentCenters;
  for (let i = 0; i < centers.length; i++) {
    for (let j = 0; j < centers.length; j++) {
      const cr = centers[i];
      const cc = centers[j];
      // Skip corners overlapping finders
      if (
        (i === 0 && j === 0) ||
        (i === 0 && j === centers.length - 1) ||
        (i === centers.length - 1 && j === 0)
      ) {
        continue;
      }
      for (let dr = -2; dr <= 2; dr++) {
        for (let dc = -2; dc <= 2; dc++) {
          const dist = Math.max(Math.abs(dr), Math.abs(dc));
          setFunction(cr + dr, cc + dc, dist !== 1);
        }
      }
    }
  }

  // Timing patterns
  for (let i = 8; i < n - 8; i++) {
    setFunction(6, i, i % 2 === 0);
    setFunction(i, 6, i % 2 === 0);
  }

  // Reserve format info areas + dark module
  for (let i = 0; i <= 8; i++) {
    if (i !== 6) {
      setFunction(8, i, false);
      setFunction(i, 8, false);
    }
  }
  for (let i = n - 8; i < n; i++) {
    setFunction(8, i, false);
    setFunction(i, 8, false);
  }
  setFunction(n - 8, 8, true);

  // Version info areas for Version >= 7
  if (spec.version >= 7) {
    const vBits = encodeVersionBits(spec.version);
    for (let i = 0; i < 18; i++) {
      const bit = ((vBits >> i) & 1) === 1;
      const a = Math.floor(i / 3);
      const b = n - 11 + (i % 3);
      setFunction(a, b, bit);
      setFunction(b, a, bit);
    }
  }

  // Place data + EC bits in zigzag columns right-to-left
  let bitIdx = 0;
  const totalBits = codewords.length * 8;
  for (let right = n - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5;
    const upward = ((right + 1) & 2) === 0;
    for (let vert = 0; vert < n; vert++) {
      const r = upward ? n - 1 - vert : vert;
      for (let j = 0; j < 2; j++) {
        const c = right - j;
        if (isFunction[r][c]) continue;
        let dark = false;
        if (bitIdx < totalBits) {
          dark = ((codewords[bitIdx >> 3] >> (7 - (bitIdx & 7))) & 1) === 1;
          bitIdx++;
        }
        modules[r][c] = dark;
      }
    }
  }

  const writeFormat = (grid: boolean[][], mask: number) => {
    const fBits = encodeFormatBits(mask);
    // Around top-left finder
    for (let i = 0; i <= 5; i++) grid[8][i] = ((fBits >> (14 - i)) & 1) === 1;
    grid[8][7] = ((fBits >> 8) & 1) === 1;
    grid[8][8] = ((fBits >> 7) & 1) === 1;
    grid[7][8] = ((fBits >> 6) & 1) === 1;
    for (let i = 0; i <= 5; i++) grid[5 - i][8] = ((fBits >> (5 - i)) & 1) === 1;

    // Bottom-left and top-right strips
    for (let i = 0; i <= 6; i++) grid[n - 1 - i][8] = ((fBits >> (14 - i)) & 1) === 1;
    for (let i = 0; i <= 7; i++) grid[8][n - 8 + i] = ((fBits >> (7 - i)) & 1) === 1;
  };

  const maskBit = (mask: number, r: number, c: number): boolean => {
    switch (mask) {
      case 0: return (r + c) % 2 === 0;
      case 1: return r % 2 === 0;
      case 2: return c % 3 === 0;
      case 3: return (r + c) % 3 === 0;
      case 4: return (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0;
      case 5: return ((r * c) % 2) + ((r * c) % 3) === 0;
      case 6: return (((r * c) % 2) + ((r * c) % 3)) % 2 === 0;
      default: return (((r + c) % 2) + ((r * c) % 3)) % 2 === 0;
    }
  };

  const evaluatePenalty = (grid: boolean[][]): number => {
    let penalty = 0;
    // Rule 1: adjacent runs in rows/cols
    for (let r = 0; r < n; r++) {
      let runLen = 1;
      for (let c = 1; c < n; c++) {
        if (grid[r][c] === grid[r][c - 1]) {
          runLen++;
          if (runLen === 5) penalty += 3;
          else if (runLen > 5) penalty += 1;
        } else {
          runLen = 1;
        }
      }
    }
    for (let c = 0; c < n; c++) {
      let runLen = 1;
      for (let r = 1; r < n; r++) {
        if (grid[r][c] === grid[r - 1][c]) {
          runLen++;
          if (runLen === 5) penalty += 3;
          else if (runLen > 5) penalty += 1;
        } else {
          runLen = 1;
        }
      }
    }
    // Rule 2: 2x2 blocks
    for (let r = 0; r < n - 1; r++) {
      for (let c = 0; c < n - 1; c++) {
        const v = grid[r][c];
        if (v === grid[r][c + 1] && v === grid[r + 1][c] && v === grid[r + 1][c + 1]) {
          penalty += 3;
        }
      }
    }
    // Rule 4: dark ratio balance
    let darkCount = 0;
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        if (grid[r][c]) darkCount++;
      }
    }
    const k = Math.floor(Math.abs(darkCount * 20 - n * n * 10) / (n * n));
    penalty += k * 10;
    return penalty;
  };

  // Pick lowest-penalty mask among 0..7
  let bestGrid = modules;
  let bestPenalty = Number.POSITIVE_INFINITY;
  for (let mask = 0; mask < 8; mask++) {
    const candidate = modules.map((row, r) =>
      row.map((val, c) => (!isFunction[r][c] && maskBit(mask, r, c) ? !val : val)),
    );
    writeFormat(candidate, mask);
    const p = evaluatePenalty(candidate);
    if (p < bestPenalty) {
      bestPenalty = p;
      bestGrid = candidate;
    }
  }

  return bestGrid;
}

export function encodeQrMatrix(text: string): boolean[][] {
  const bytes = new TextEncoder().encode(text);
  const spec = QR_SPECS_M.find((s) => totalDataCodewords(s) - 2 >= bytes.length);
  if (!spec) {
    throw new Error("QR payload exceeds maximum supported capacity (150 bytes).");
  }
  const codewords = buildCodewords(bytes, spec);
  return buildMatrix(spec, codewords);
}

export function generateQrSvg(
  text: string,
  options?: { fgColor?: string; bgColor?: string; quietZone?: number },
): string {
  const matrix = encodeQrMatrix(text);
  const fg = options?.fgColor ?? "#14532D";
  const bg = options?.bgColor ?? "#FFFFFF";
  const qz = options?.quietZone ?? 4;
  const totalSize = matrix.length + qz * 2;

  const rects: string[] = [];
  for (let r = 0; r < matrix.length; r++) {
    for (let c = 0; c < matrix.length; c++) {
      if (matrix[r][c]) {
        rects.push(`M${c + qz},${r + qz}h1v1h-1z`);
      }
    }
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${totalSize} ${totalSize}" shape-rendering="crispEdges"><rect width="${totalSize}" height="${totalSize}" fill="${bg}"/><path d="${rects.join("")}" fill="${fg}"/></svg>`;
}

export function generateQrDataUrl(
  text: string,
  options?: { fgColor?: string; bgColor?: string; quietZone?: number },
): string {
  const svg = generateQrSvg(text, options);
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}
