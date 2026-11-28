// Self-contained QR Code Generator (Byte mode, ECC Level L, Versions 1..15).
// No external network calls or dependencies, fully Manifest V3 CSP compliant.

const EXP = new Uint8Array(512);
const LOG = new Uint8Array(256);

(function initGalois() {
  let x = 1;
  for (let i = 0; i < 255; i++) {
    EXP[i] = x;
    LOG[x] = i;
    x <<= 1;
    if (x & 0x100) x ^= 0x11d;
  }
  for (let i = 255; i < 512; i++) {
    EXP[i] = EXP[i - 255];
  }
})();

function gfMul(a, b) {
  if (a === 0 || b === 0) return 0;
  return EXP[LOG[a] + LOG[b]];
}

function rsGeneratorPoly(degree) {
  let poly = [1];
  for (let i = 0; i < degree; i++) {
    const next = new Array(poly.length + 1).fill(0);
    const factor = EXP[i];
    for (let j = 0; j < poly.length; j++) {
      next[j] ^= poly[j];
      next[j + 1] ^= gfMul(poly[j], factor);
    }
    poly = next;
  }
  return poly;
}

function rsEncode(dataBytes, ecLen) {
  const gen = rsGeneratorPoly(ecLen);
  const res = new Uint8Array(dataBytes.length + ecLen);
  res.set(dataBytes, 0);
  for (let i = 0; i < dataBytes.length; i++) {
    const coef = res[i];
    if (coef !== 0) {
      for (let j = 0; j < gen.length; j++) {
        res[i + j] ^= gfMul(gen[j], coef);
      }
    }
  }
  return res.slice(dataBytes.length);
}

// [version]: [dataCapacityBytes_L, ecPerBlock, blocksG1, dataG1, blocksG2, dataG2, alignCoords]
const VERSION_TABLE = {
  1: [19, 7, 1, 19, 0, 0, []],
  2: [34, 10, 1, 34, 0, 0, [6, 18]],
  3: [55, 15, 1, 55, 0, 0, [6, 22]],
  4: [80, 20, 1, 80, 0, 0, [6, 26]],
  5: [108, 26, 1, 108, 0, 0, [6, 30]],
  6: [136, 18, 2, 68, 0, 0, [6, 34]],
  7: [156, 20, 2, 78, 0, 0, [6, 22, 38]],
  8: [194, 24, 2, 97, 0, 0, [6, 24, 42]],
  9: [232, 30, 2, 116, 0, 0, [6, 26, 46]],
  10: [274, 18, 2, 68, 2, 69, [6, 28, 50]],
  11: [324, 20, 4, 81, 0, 0, [6, 30, 54]],
  12: [370, 24, 2, 92, 2, 93, [6, 32, 58]],
  13: [428, 26, 4, 107, 0, 0, [6, 34, 62]],
  14: [461, 30, 3, 115, 1, 116, [6, 26, 46, 66]],
  15: [523, 22, 5, 87, 1, 88, [6, 26, 48, 70]]
};

// Precomputed 15-bit format info for ECC Level L (01) + mask 0..7 with BCH + 0x5412 mask
const FORMAT_INFO_L = [
  0x77c4, 0x72f3, 0x7daa, 0x789d, 0x662f, 0x6318, 0x6c41, 0x6976
];

// Precomputed 18-bit version info for versions 7..15
const VERSION_INFO = {
  7: 0x07c94,
  8: 0x085bc,
  9: 0x09a99,
  10: 0x0a4d3,
  11: 0x0bbf6,
  12: 0x0c762,
  13: 0x0d847,
  14: 0x0e60d,
  15: 0x0f928
};

function encodeByteData(text) {
  const utf8 = new TextEncoder().encode(text);
  let version = 1;
  while (version <= 15) {
    const [cap] = VERSION_TABLE[version];
    const countBits = version <= 9 ? 8 : 16;
    const neededBytes = Math.ceil((4 + countBits + utf8.length * 8) / 8);
    if (neededBytes <= cap) break;
    version++;
  }
  if (version > 15) {
    throw new Error('QR payload is too large.');
  }

  const [cap, ecPerBlock, b1, d1, b2, d2] = VERSION_TABLE[version];
  const countBits = version <= 9 ? 8 : 16;
  const bits = [];
  const pushBits = (val, len) => {
    for (let i = len - 1; i >= 0; i--) bits.push((val >> i) & 1);
  };

  pushBits(0b0100, 4); // Byte mode
  pushBits(utf8.length, countBits);
  for (const b of utf8) pushBits(b, 8);

  const maxBits = cap * 8;
  const terminator = Math.min(4, maxBits - bits.length);
  for (let i = 0; i < terminator; i++) bits.push(0);
  while (bits.length % 8 !== 0) bits.push(0);

  const dataBytes = [];
  for (let i = 0; i < bits.length; i += 8) {
    let byte = 0;
    for (let j = 0; j < 8; j++) byte = (byte << 1) | bits[i + j];
    dataBytes.push(byte);
  }

  const pads = [0xec, 0x11];
  let padIdx = 0;
  while (dataBytes.length < cap) {
    dataBytes.push(pads[padIdx % 2]);
    padIdx++;
  }

  // Split into RS blocks and interleave
  const blocks = [];
  const ecBlocks = [];
  let offset = 0;
  for (let i = 0; i < b1; i++) {
    const slice = new Uint8Array(dataBytes.slice(offset, offset + d1));
    offset += d1;
    blocks.push(slice);
    ecBlocks.push(rsEncode(slice, ecPerBlock));
  }
  for (let i = 0; i < b2; i++) {
    const slice = new Uint8Array(dataBytes.slice(offset, offset + d2));
    offset += d2;
    blocks.push(slice);
    ecBlocks.push(rsEncode(slice, ecPerBlock));
  }

  const codewords = [];
  const maxDataLen = Math.max(d1, d2);
  for (let i = 0; i < maxDataLen; i++) {
    for (const blk of blocks) {
      if (i < blk.length) codewords.push(blk[i]);
    }
  }
  for (let i = 0; i < ecPerBlock; i++) {
    for (const ec of ecBlocks) {
      codewords.push(ec[i]);
    }
  }

  return { version, codewords };
}

function buildBaseMatrix(version) {
  const size = version * 4 + 17;
  const grid = Array.from({ length: size }, () => new Int8Array(size).fill(-1));
  const reserved = Array.from({ length: size }, () => new Uint8Array(size));

  const setModule = (r, c, val, isReserved = true) => {
    if (r < 0 || r >= size || c < 0 || c >= size) return;
    grid[r][c] = val;
    if (isReserved) reserved[r][c] = 1;
  };

  const placeFinder = (row, col) => {
    for (let r = -1; r <= 7; r++) {
      for (let c = -1; c <= 7; c++) {
        const rr = row + r;
        const cc = col + c;
        if (rr < 0 || rr >= size || cc < 0 || cc >= size) continue;
        const inBorder = r === -1 || r === 7 || c === -1 || c === 7;
        const dark =
          !inBorder &&
          (r === 0 || r === 6 || c === 0 || c === 6 || (r >= 2 && r <= 4 && c >= 2 && c <= 4));
        setModule(rr, cc, dark ? 1 : 0, true);
      }
    }
  };

  placeFinder(0, 0);
  placeFinder(0, size - 7);
  placeFinder(size - 7, 0);

  // Timing patterns
  for (let i = 8; i < size - 8; i++) {
    const bit = i % 2 === 0 ? 1 : 0;
    if (!reserved[6][i]) setModule(6, i, bit, true);
    if (!reserved[i][6]) setModule(i, 6, bit, true);
  }

  // Alignment patterns
  const alignCoords = VERSION_TABLE[version][6];
  for (const r of alignCoords) {
    for (const c of alignCoords) {
      if (reserved[r][c]) continue;
      for (let dr = -2; dr <= 2; dr++) {
        for (let dc = -2; dc <= 2; dc++) {
          const dark = Math.abs(dr) === 2 || Math.abs(dc) === 2 || (dr === 0 && dc === 0);
          setModule(r + dr, c + dc, dark ? 1 : 0, true);
        }
      }
    }
  }

  // Dark module
  setModule(4 * version + 9, 8, 1, true);

  // Reserve format info zones
  for (let i = 0; i < 9; i++) {
    if (!reserved[8][i]) reserved[8][i] = 1;
    if (!reserved[i][8]) reserved[i][8] = 1;
  }
  for (let i = 0; i < 8; i++) {
    if (!reserved[8][size - 1 - i]) reserved[8][size - 1 - i] = 1;
    if (!reserved[size - 1 - i][8]) reserved[size - 1 - i][8] = 1;
  }

  // Version info zones for v >= 7
  if (version >= 7) {
    const vBits = VERSION_INFO[version];
    for (let i = 0; i < 18; i++) {
      const bit = (vBits >> i) & 1;
      const r = Math.floor(i / 3);
      const c = size - 11 + (i % 3);
      setModule(r, c, bit, true);
      setModule(c, r, bit, true);
    }
  }

  return { size, grid, reserved };
}

function placeCodewords(size, grid, reserved, codewords) {
  let bitIdx = 0;
  const totalBits = codewords.length * 8;
  let dirUp = true;

  for (let col = size - 1; col > 0; col -= 2) {
    if (col === 6) col--;
    for (let i = 0; i < size; i++) {
      const row = dirUp ? size - 1 - i : i;
      for (let dx = 0; dx < 2; dx++) {
        const c = col - dx;
        if (reserved[row][c]) continue;
        let bit = 0;
        if (bitIdx < totalBits) {
          bit = (codewords[bitIdx >> 3] >> (7 - (bitIdx & 7))) & 1;
          bitIdx++;
        }
        grid[row][c] = bit;
      }
    }
    dirUp = !dirUp;
  }
}

const MASK_FNS = [
  (r, c) => (r + c) % 2 === 0,
  (r) => r % 2 === 0,
  (_, c) => c % 3 === 0,
  (r, c) => (r + c) % 3 === 0,
  (r, c) => (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0,
  (r, c) => ((r * c) % 2) + ((r * c) % 3) === 0,
  (r, c) => (((r * c) % 2) + ((r * c) % 3)) % 2 === 0,
  (r, c) => (((r + c) % 2) + ((r * c) % 3)) % 2 === 0
];

function applyFormatAndMask(baseGrid, reserved, size, maskId) {
  const g = baseGrid.map((row) => new Int8Array(row));
  const maskFn = MASK_FNS[maskId];

  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (!reserved[r][c] && maskFn(r, c)) {
        g[r][c] ^= 1;
      }
    }
  }

  const fmt = FORMAT_INFO_L[maskId];
  // Place 15 format bits MSB-first (b=0 is bit 14, b=14 is bit 0)
  for (let b = 0; b < 15; b++) {
    const bit = (fmt >> (14 - b)) & 1;

    // Copy 1: around top-left finder
    if (b < 6) g[8][b] = bit;
    else if (b === 6) g[8][7] = bit;
    else if (b === 7) g[8][8] = bit;
    else if (b === 8) g[7][8] = bit;
    else g[14 - b][8] = bit;

    // Copy 2: bottom-left vertical & top-right horizontal
    if (b < 7) g[size - 1 - b][8] = bit;
    else g[8][size - 15 + b] = bit;
  }

  return g;
}

function penaltyScore(g, size) {
  let score = 0;
  // Rule 1: horizontal & vertical runs
  for (let r = 0; r < size; r++) {
    let runH = 1;
    let runV = 1;
    for (let c = 1; c < size; c++) {
      if (g[r][c] === g[r][c - 1]) {
        runH++;
        if (runH === 5) score += 3;
        else if (runH > 5) score += 1;
      } else {
        runH = 1;
      }
      if (g[c][r] === g[c - 1][r]) {
        runV++;
        if (runV === 5) score += 3;
        else if (runV > 5) score += 1;
      } else {
        runV = 1;
      }
    }
  }
  // Rule 2: 2x2 blocks
  for (let r = 0; r < size - 1; r++) {
    for (let c = 0; c < size - 1; c++) {
      const v = g[r][c];
      if (v === g[r][c + 1] && v === g[r + 1][c] && v === g[r + 1][c + 1]) {
        score += 3;
      }
    }
  }
  // Rule 4: dark ratio balance
  let dark = 0;
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (g[r][c]) dark++;
    }
  }
  const pct = (dark * 100) / (size * size);
  score += Math.floor(Math.abs(pct - 50) / 5) * 10;
  return score;
}

export function generateQrMatrix(text) {
  const { version, codewords } = encodeByteData(String(text || 'https://example.com'));
  const { size, grid, reserved } = buildBaseMatrix(version);
  placeCodewords(size, grid, reserved, codewords);

  let bestMask = 0;
  let bestScore = Infinity;
  let bestGrid = null;

  for (let m = 0; m < 8; m++) {
    const candidate = applyFormatAndMask(grid, reserved, size, m);
    const s = penaltyScore(candidate, size);
    if (s < bestScore) {
      bestScore = s;
      bestMask = m;
      bestGrid = candidate;
    }
  }

  return { size, matrix: bestGrid, version, mask: bestMask };
}

export function renderQrSvg(text, pxSize = 152, darkColor = '#181622', lightColor = '#ffffff') {
  const { size, matrix } = generateQrMatrix(text);
  const quiet = 2;
  const total = size + quiet * 2;
  let paths = '';
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (matrix[r][c] === 1) {
        paths += `M${c + quiet},${r + quiet}h1v1h-1z`;
      }
    }
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${pxSize}" height="${pxSize}" viewBox="0 0 ${total} ${total}" shape-rendering="crispEdges" role="img" aria-label="QR Code"><rect width="${total}" height="${total}" fill="${lightColor}"/><path d="${paths}" fill="${darkColor}"/></svg>`;
}
