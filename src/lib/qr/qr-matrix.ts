/**
 * Standards-compliant ISO/IEC 18004 QR Code encoder (Byte mode, ECC Level M, Versions 1-10).
 * Supports payloads up to 213 UTF-8 bytes without external network dependencies.
 */

// GF(256) with primitive polynomial 0x11d (285)
const EXP_TABLE = new Uint8Array(512);
const LOG_TABLE = new Uint8Array(256);

(() => {
  let x = 1;
  for (let i = 0; i < 255; i++) {
    EXP_TABLE[i] = x;
    EXP_TABLE[i + 255] = x;
    LOG_TABLE[x] = i;
    x <<= 1;
    if (x & 0x100) x ^= 0x11d;
  }
})();

function gfMul(a: number, b: number): number {
  if (a === 0 || b === 0) return 0;
  return EXP_TABLE[LOG_TABLE[a] + LOG_TABLE[b]];
}

function rsGeneratorPoly(degree: number): number[] {
  let poly = [1];
  for (let i = 0; i < degree; i++) {
    const next = new Array(poly.length + 1).fill(0);
    const factor = EXP_TABLE[i];
    for (let j = 0; j < poly.length; j++) {
      next[j] ^= poly[j];
      next[j + 1] ^= gfMul(poly[j], factor);
    }
    poly = next;
  }
  return poly;
}

function rsEncode(data: number[], ecCount: number): number[] {
  const gen = rsGeneratorPoly(ecCount);
  const res = new Array(data.length + ecCount).fill(0);
  for (let i = 0; i < data.length; i++) res[i] = data[i];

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

// Level M capacity & block tables for Versions 1..10:
// [totalDataCodewords, ecPerBlock, numBlocksGroup1, dataPerBlockG1, numBlocksGroup2, dataPerBlockG2]
const VERSION_M_SPECS: Record<
  number,
  {
    totalData: number;
    ecPerBlock: number;
    blocks: Array<{ count: number; dataLen: number }>;
    alignment: number[];
  }
> = {
  1: { totalData: 16, ecPerBlock: 10, blocks: [{ count: 1, dataLen: 16 }], alignment: [] },
  2: { totalData: 28, ecPerBlock: 16, blocks: [{ count: 1, dataLen: 28 }], alignment: [6, 18] },
  3: { totalData: 44, ecPerBlock: 26, blocks: [{ count: 1, dataLen: 44 }], alignment: [6, 22] },
  4: { totalData: 64, ecPerBlock: 18, blocks: [{ count: 2, dataLen: 32 }], alignment: [6, 26] },
  5: { totalData: 86, ecPerBlock: 24, blocks: [{ count: 2, dataLen: 43 }], alignment: [6, 30] },
  6: { totalData: 108, ecPerBlock: 16, blocks: [{ count: 4, dataLen: 27 }], alignment: [6, 34] },
  7: { totalData: 124, ecPerBlock: 18, blocks: [{ count: 4, dataLen: 31 }], alignment: [6, 22, 38] },
  8: {
    totalData: 154,
    ecPerBlock: 22,
    blocks: [
      { count: 2, dataLen: 38 },
      { count: 2, dataLen: 39 },
    ],
    alignment: [6, 24, 42],
  },
  9: {
    totalData: 182,
    ecPerBlock: 22,
    blocks: [
      { count: 3, dataLen: 36 },
      { count: 2, dataLen: 37 },
    ],
    alignment: [6, 26, 46],
  },
  10: {
    totalData: 216,
    ecPerBlock: 26,
    blocks: [
      { count: 4, dataLen: 43 },
      { count: 1, dataLen: 44 },
    ],
    alignment: [6, 28, 50],
  },
};

// Format strings for ECC Level M (00) + mask 0..7 with BCH + 0x5412 XOR
const FORMAT_INFO_M = [
  0x5412, 0x5125, 0x5e7c, 0x5b4b, 0x45f9, 0x40ce, 0x4f97, 0x4aa0,
];

// Version info strings for Versions 7..10
const VERSION_INFO: Record<number, number> = {
  7: 0x07c94,
  8: 0x085bc,
  9: 0x09a99,
  10: 0x0a4d3,
};

function selectVersion(byteLen: number): number {
  for (let v = 1; v <= 10; v++) {
    const countBits = v <= 9 ? 8 : 16;
    const overheadBytes = Math.ceil((4 + countBits) / 8);
    if (byteLen + overheadBytes <= VERSION_M_SPECS[v].totalData) {
      return v;
    }
  }
  throw new Error("QR payload too long (max 213 bytes supported).");
}

function buildDataCodewords(bytes: Uint8Array, version: number): number[] {
  const spec = VERSION_M_SPECS[version];
  const bits: number[] = [];
  const pushBits = (val: number, len: number) => {
    for (let i = len - 1; i >= 0; i--) bits.push((val >> i) & 1);
  };

  // Byte mode indicator: 0100
  pushBits(0b0100, 4);
  pushBits(bytes.length, version <= 9 ? 8 : 16);
  for (const b of bytes) pushBits(b, 8);

  const maxBits = spec.totalData * 8;
  const terminatorLen = Math.min(4, maxBits - bits.length);
  pushBits(0, terminatorLen);

  while (bits.length % 8 !== 0) bits.push(0);

  const codewords: number[] = [];
  for (let i = 0; i < bits.length; i += 8) {
    let byte = 0;
    for (let j = 0; j < 8; j++) byte = (byte << 1) | bits[i + j];
    codewords.push(byte);
  }

  let padToggle = true;
  while (codewords.length < spec.totalData) {
    codewords.push(padToggle ? 0xec : 0x11);
    padToggle = !padToggle;
  }

  // Split into RS blocks & interleave
  const dataBlocks: number[][] = [];
  const ecBlocks: number[][] = [];
  let offset = 0;
  for (const bGroup of spec.blocks) {
    for (let c = 0; c < bGroup.count; c++) {
      const slice = codewords.slice(offset, offset + bGroup.dataLen);
      offset += bGroup.dataLen;
      dataBlocks.push(slice);
      ecBlocks.push(rsEncode(slice, spec.ecPerBlock));
    }
  }

  const interleaved: number[] = [];
  const maxDataLen = Math.max(...dataBlocks.map((b) => b.length));
  for (let i = 0; i < maxDataLen; i++) {
    for (const blk of dataBlocks) {
      if (i < blk.length) interleaved.push(blk[i]);
    }
  }
  for (let i = 0; i < spec.ecPerBlock; i++) {
    for (const blk of ecBlocks) {
      interleaved.push(blk[i]);
    }
  }

  return interleaved;
}

function createMatrix(version: number) {
  const size = version * 4 + 17;
  const grid: number[][] = Array.from({ length: size }, () =>
    new Array(size).fill(-1)
  );
  const isReserved: boolean[][] = Array.from({ length: size }, () =>
    new Array(size).fill(false)
  );

  const setModule = (r: number, c: number, val: number, reserve = true) => {
    if (r < 0 || c < 0 || r >= size || c >= size) return;
    grid[r][c] = val;
    if (reserve) isReserved[r][c] = true;
  };

  const placeFinder = (top: number, left: number) => {
    for (let dr = -1; dr <= 7; dr++) {
      for (let dc = -1; dc <= 7; dc++) {
        const r = top + dr;
        const c = left + dc;
        if (r < 0 || c < 0 || r >= size || c >= size) continue;
        const inSeparator = dr === -1 || dr === 7 || dc === -1 || dc === 7;
        const onOuter = dr === 0 || dr === 6 || dc === 0 || dc === 6;
        const inCore = dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4;
        const dark = !inSeparator && (onOuter || inCore);
        setModule(r, c, dark ? 1 : 0, true);
      }
    }
  };

  placeFinder(0, 0);
  placeFinder(0, size - 7);
  placeFinder(size - 7, 0);

  // Timing patterns
  for (let i = 8; i < size - 8; i++) {
    const dark = i % 2 === 0 ? 1 : 0;
    if (!isReserved[6][i]) setModule(6, i, dark, true);
    if (!isReserved[i][6]) setModule(i, 6, dark, true);
  }

  // Dark module
  setModule(size - 8, 8, 1, true);

  // Alignment patterns
  const alignCoords = VERSION_M_SPECS[version].alignment;
  for (const r of alignCoords) {
    for (const c of alignCoords) {
      if (isReserved[r][c]) continue;
      for (let dr = -2; dr <= 2; dr++) {
        for (let dc = -2; dc <= 2; dc++) {
          const dark =
            Math.abs(dr) === 2 ||
            Math.abs(dc) === 2 ||
            (dr === 0 && dc === 0);
          setModule(r + dr, c + dc, dark ? 1 : 0, true);
        }
      }
    }
  }

  // Reserve format info cells
  for (let i = 0; i <= 8; i++) {
    if (!isReserved[8][i]) setModule(8, i, 0, true);
    if (!isReserved[i][8]) setModule(i, 8, 0, true);
  }
  for (let i = 0; i < 8; i++) {
    setModule(8, size - 1 - i, 0, true);
  }
  for (let i = 0; i < 7; i++) {
    setModule(size - 1 - i, 8, 0, true);
  }

  // Reserve & write version info for >= 7
  if (version >= 7) {
    const vBits = VERSION_INFO[version];
    for (let i = 0; i < 18; i++) {
      const bit = (vBits >> i) & 1;
      const a = Math.floor(i / 3);
      const b = i % 3;
      setModule(size - 11 + b, a, bit, true);
      setModule(a, size - 11 + b, bit, true);
    }
  }

  return { size, grid, isReserved };
}

function placeDataAndEvaluate(
  version: number,
  codewords: number[]
): boolean[][] {
  const { size, grid, isReserved } = createMatrix(version);
  const allBits: number[] = [];
  for (const cw of codewords) {
    for (let i = 7; i >= 0; i--) allBits.push((cw >> i) & 1);
  }

  let bitIdx = 0;
  let goingUp = true;
  for (let col = size - 1; col > 0; col -= 2) {
    if (col === 6) col--;
    for (let rowOffset = 0; rowOffset < size; rowOffset++) {
      const row = goingUp ? size - 1 - rowOffset : rowOffset;
      for (let dc = 0; dc < 2; dc++) {
        const c = col - dc;
        if (!isReserved[row][c]) {
          grid[row][c] = bitIdx < allBits.length ? allBits[bitIdx++] : 0;
        }
      }
    }
    goingUp = !goingUp;
  }

  // Evaluate masks 0..7 and pick lowest penalty
  const maskFn = (mask: number, r: number, c: number): boolean => {
    switch (mask) {
      case 0:
        return (r + c) % 2 === 0;
      case 1:
        return r % 2 === 0;
      case 2:
        return c % 3 === 0;
      case 3:
        return (r + c) % 3 === 0;
      case 4:
        return (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0;
      case 5:
        return ((r * c) % 2) + ((r * c) % 3) === 0;
      case 6:
        return (((r * c) % 2) + ((r * c) % 3)) % 2 === 0;
      case 7:
      default:
        return (((r + c) % 2) + ((r * c) % 3)) % 2 === 0;
    }
  };

  let bestMask = 0;
  let bestPenalty = Infinity;
  let bestGrid: number[][] = grid;

  for (let mask = 0; mask < 8; mask++) {
    const candidate = grid.map((row, r) =>
      row.map((val, c) =>
        isReserved[r][c] ? val : maskFn(mask, r, c) ? val ^ 1 : val
      )
    );

    // Apply format bits for ECC M + mask
    const fmt = FORMAT_INFO_M[mask];
    for (let i = 0; i <= 5; i++) candidate[8][i] = (fmt >> (14 - i)) & 1;
    candidate[8][7] = (fmt >> 8) & 1;
    candidate[8][8] = (fmt >> 7) & 1;
    candidate[7][8] = (fmt >> 6) & 1;
    for (let i = 9; i <= 14; i++) candidate[14 - i][8] = (fmt >> (14 - i)) & 1;

    for (let i = 0; i < 8; i++) candidate[8][size - 1 - i] = (fmt >> i) & 1;
    for (let i = 0; i < 7; i++) candidate[size - 7 + i][8] = (fmt >> (8 + i)) & 1;

    const penalty = scoreMatrix(candidate);
    if (penalty < bestPenalty) {
      bestPenalty = penalty;
      bestMask = mask;
      bestGrid = candidate;
    }
  }

  void bestMask;
  return bestGrid.map((row) => row.map((v) => v === 1));
}

function scoreMatrix(m: number[][]): number {
  const n = m.length;
  let penalty = 0;

  // Rule 1: 5+ consecutive same-color modules
  for (let r = 0; r < n; r++) {
    let runLen = 1;
    for (let c = 1; c < n; c++) {
      if (m[r][c] === m[r][c - 1]) {
        runLen++;
      } else {
        if (runLen >= 5) penalty += 3 + (runLen - 5);
        runLen = 1;
      }
    }
    if (runLen >= 5) penalty += 3 + (runLen - 5);
  }
  for (let c = 0; c < n; c++) {
    let runLen = 1;
    for (let r = 1; r < n; r++) {
      if (m[r][c] === m[r - 1][c]) {
        runLen++;
      } else {
        if (runLen >= 5) penalty += 3 + (runLen - 5);
        runLen = 1;
      }
    }
    if (runLen >= 5) penalty += 3 + (runLen - 5);
  }

  // Rule 2: 2x2 blocks
  for (let r = 0; r < n - 1; r++) {
    for (let c = 0; c < n - 1; c++) {
      const v = m[r][c];
      if (v === m[r][c + 1] && v === m[r + 1][c] && v === m[r + 1][c + 1]) {
        penalty += 3;
      }
    }
  }

  // Rule 4: dark ratio balance
  let darkCount = 0;
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      if (m[r][c] === 1) darkCount++;
    }
  }
  const pct = (darkCount * 100) / (n * n);
  penalty += Math.floor(Math.abs(pct - 50) / 5) * 10;

  return penalty;
}

export function encodeQrMatrix(text: string): boolean[][] {
  const bytes = new TextEncoder().encode(text);
  const version = selectVersion(bytes.length);
  const codewords = buildDataCodewords(bytes, version);
  return placeDataAndEvaluate(version, codewords);
}
