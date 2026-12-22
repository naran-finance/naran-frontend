/**
 * QR 코드(ISO/IEC 18004)를 칸의 배열로 만든다. 2단계 인증을 등록할 때만 쓴다.
 * 비밀 값이 든 주소를 바깥 서비스에 보내 그리게 할 수 없어서 브라우저 안에서 직접 만든다.
 * 글자는 모두 바이트로 넣고, 오류 복원은 M 단계(약 15%)다.
 */

/** 버전 1~20의 M 단계: [블록 하나의 복원 바이트 수, 블록 수] */
const LEVEL_M: [number, number][] = [
  [10, 1], [16, 1], [26, 1], [18, 2], [24, 2], [16, 4], [18, 4], [22, 4], [22, 5], [26, 5],
  [30, 5], [22, 8], [22, 9], [24, 9], [24, 10], [28, 10], [28, 11], [26, 13], [26, 14], [26, 16],
];

type Grid = boolean[][];

/** 이 버전에서 자료와 복원 바이트를 모두 합친 수 */
function totalBytes(version: number): number {
  let modules = (16 * version + 128) * version + 64;
  if (version >= 2) {
    const align = Math.floor(version / 7) + 2;
    modules -= (25 * align - 10) * align - 55;
    if (version >= 7) modules -= 36;
  }
  return Math.floor(modules / 8);
}

const dataBytes = (version: number) => totalBytes(version) - LEVEL_M[version - 1][0] * LEVEL_M[version - 1][1];

/** GF(2^8)의 곱셈. 나머지를 내는 식은 x^8 + x^4 + x^3 + x^2 + 1이다. */
function multiply(a: number, b: number): number {
  let product = 0;
  for (let bit = 7; bit >= 0; bit -= 1) {
    product = (product << 1) ^ ((product >>> 7) * 0x11d);
    product ^= ((b >>> bit) & 1) * a;
  }
  return product;
}

/** 리드-솔로몬 복원 바이트 */
function errorBytes(data: number[], count: number): number[] {
  const divisor = Array.from<unknown, number>({ length: count }, (_, index) => (index === count - 1 ? 1 : 0));
  let root = 1;
  for (let i = 0; i < count; i += 1) {
    for (let j = 0; j < count; j += 1) {
      divisor[j] = multiply(divisor[j], root) ^ (j + 1 < count ? divisor[j + 1] : 0);
    }
    root = multiply(root, 2);
  }
  const rest = Array.from({ length: count }, () => 0);
  for (const byte of data) {
    const factor = byte ^ rest.shift()!;
    rest.push(0);
    divisor.forEach((value, index) => { rest[index] ^= multiply(value, factor); });
  }
  return rest;
}

/** 머리말, 자료, 채움을 넣고 블록으로 나눠 복원 바이트까지 섞은 최종 순서 */
function codewords(text: Uint8Array, version: number): number[] {
  const bits: number[] = [];
  const push = (value: number, length: number) => { for (let i = length - 1; i >= 0; i -= 1) bits.push((value >>> i) & 1); };
  push(0b0100, 4);
  push(text.length, version < 10 ? 8 : 16);
  text.forEach(byte => push(byte, 8));
  const capacity = dataBytes(version) * 8;
  push(0, Math.min(4, capacity - bits.length));
  push(0, (8 - (bits.length % 8)) % 8);
  for (let pad = 0xec; bits.length < capacity; pad ^= 0xec ^ 0x11) push(pad, 8);

  const data: number[] = [];
  for (let i = 0; i < bits.length; i += 8) data.push(Number.parseInt(bits.slice(i, i + 8).join(""), 2));

  const [errorCount, blockCount] = LEVEL_M[version - 1];
  const total = totalBytes(version);
  const shortBlocks = blockCount - (total % blockCount);
  const shortData = Math.floor(total / blockCount) - errorCount;
  const blocks: { data: number[]; error: number[] }[] = [];
  for (let i = 0, at = 0; i < blockCount; i += 1) {
    const part = data.slice(at, at + shortData + (i < shortBlocks ? 0 : 1));
    at += part.length;
    blocks.push({ data: part, error: errorBytes(part, errorCount) });
  }
  const mixed: number[] = [];
  for (let i = 0; i <= shortData; i += 1) blocks.forEach(block => { if (i < block.data.length) mixed.push(block.data[i]); });
  for (let i = 0; i < errorCount; i += 1) blocks.forEach(block => mixed.push(block.error[i]));
  return mixed;
}

function alignmentCenters(version: number): number[] {
  if (version === 1) return [];
  const count = Math.floor(version / 7) + 2;
  const step = Math.ceil((version * 4 + 4) / (count * 2 - 2)) * 2;
  const centers = [6];
  for (let position = version * 4 + 10; centers.length < count; position -= step) centers.splice(1, 0, position);
  return centers;
}

const MASKS: ((x: number, y: number) => boolean)[] = [
  (x, y) => (x + y) % 2 === 0,
  (_, y) => y % 2 === 0,
  x => x % 3 === 0,
  (x, y) => (x + y) % 3 === 0,
  (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0,
  (x, y) => ((x * y) % 2) + ((x * y) % 3) === 0,
  (x, y) => (((x * y) % 2) + ((x * y) % 3)) % 2 === 0,
  (x, y) => (((x + y) % 2) + ((x * y) % 3)) % 2 === 0,
];

/** 위치, 정렬, 시간 무늬와 버전 정보를 그린다. reserved는 자료를 넣지 않는 칸이다. */
function frame(version: number): { grid: Grid; reserved: Grid } {
  const size = version * 4 + 17;
  const empty = () => Array.from({ length: size }, () => Array.from({ length: size }, () => false));
  const grid = empty();
  const reserved = empty();
  const set = (x: number, y: number, dark: boolean) => {
    if (x < 0 || y < 0 || x >= size || y >= size) return;
    grid[y][x] = dark;
    reserved[y][x] = true;
  };
  for (let i = 0; i < size; i += 1) {
    set(6, i, i % 2 === 0);
    set(i, 6, i % 2 === 0);
  }
  for (const [cx, cy] of [[3, 3], [size - 4, 3], [3, size - 4]]) {
    for (let dy = -4; dy <= 4; dy += 1) {
      for (let dx = -4; dx <= 4; dx += 1) {
        const distance = Math.max(Math.abs(dx), Math.abs(dy));
        set(cx + dx, cy + dy, distance !== 2 && distance !== 4);
      }
    }
  }
  const centers = alignmentCenters(version);
  const last = centers.length - 1;
  centers.forEach((cx, i) => centers.forEach((cy, j) => {
    // 세 모서리는 위치 무늬가 차지한다.
    if ((i === 0 && j === 0) || (i === 0 && j === last) || (i === last && j === 0)) return;
    for (let dy = -2; dy <= 2; dy += 1) {
      for (let dx = -2; dx <= 2; dx += 1) set(cx + dx, cy + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
    }
  }));
  if (version >= 7) {
    let rest = version;
    for (let i = 0; i < 12; i += 1) rest = (rest << 1) ^ ((rest >>> 11) * 0x1f25);
    const bits = (version << 12) | rest;
    for (let i = 0; i < 18; i += 1) {
      const dark = ((bits >>> i) & 1) === 1;
      const a = size - 11 + (i % 3);
      const b = Math.floor(i / 3);
      set(a, b, dark);
      set(b, a, dark);
    }
  }
  drawFormat(set, size, 0);
  return { grid, reserved };
}

function drawFormat(set: (x: number, y: number, dark: boolean) => void, size: number, mask: number) {
  // M 단계의 번호는 0이라 자료는 마스크 번호뿐이다.
  let rest = mask;
  for (let i = 0; i < 10; i += 1) rest = (rest << 1) ^ ((rest >>> 9) * 0x537);
  const bits = ((mask << 10) | rest) ^ 0x5412;
  const bit = (index: number) => ((bits >>> index) & 1) === 1;
  for (let i = 0; i <= 5; i += 1) set(8, i, bit(i));
  set(8, 7, bit(6));
  set(8, 8, bit(7));
  set(7, 8, bit(8));
  for (let i = 9; i < 15; i += 1) set(14 - i, 8, bit(i));
  for (let i = 0; i < 8; i += 1) set(size - 1 - i, 8, bit(i));
  for (let i = 8; i < 15; i += 1) set(8, size - 15 + i, bit(i));
  set(8, size - 8, true);
}

/** 오른쪽 아래부터 두 줄씩 위아래로 오가며 자료를 채운다. */
function fill(grid: Grid, reserved: Grid, bytes: number[]) {
  const size = grid.length;
  let at = 0;
  for (let right = size - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5;
    for (let step = 0; step < size; step += 1) {
      const upward = ((right + 1) & 2) === 0;
      const y = upward ? size - 1 - step : step;
      for (const x of [right, right - 1]) {
        if (reserved[y][x] || at >= bytes.length * 8) continue;
        grid[y][x] = ((bytes[at >>> 3] >>> (7 - (at & 7))) & 1) === 1;
        at += 1;
      }
    }
  }
}

/** 읽기 어려운 무늬에 매기는 벌점. 여덟 마스크 가운데 가장 낮은 것을 고른다. */
function penalty(grid: Grid): number {
  const size = grid.length;
  let score = 0;
  const lines = [...grid, ...grid.map((_, x) => grid.map(row => row[x]))];
  for (const line of lines) {
    let run = 1;
    for (let i = 1; i <= size; i += 1) {
      if (i < size && line[i] === line[i - 1]) run += 1;
      else {
        if (run >= 5) score += run - 2;
        run = 1;
      }
    }
    const text = line.map(dark => (dark ? "1" : "0")).join("");
    for (let i = 0; i + 11 <= size; i += 1) {
      const part = text.slice(i, i + 11);
      if (part === "10111010000" || part === "00001011101") score += 40;
    }
  }
  let dark = 0;
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      if (grid[y][x]) dark += 1;
      if (x + 1 < size && y + 1 < size && grid[y][x] === grid[y][x + 1] && grid[y][x] === grid[y + 1][x] && grid[y][x] === grid[y + 1][x + 1]) score += 3;
    }
  }
  return score + Math.floor(Math.abs((dark * 100) / (size * size) - 50) / 5) * 10;
}

/** @param mask 시험할 때만 준다. 비우면 벌점이 가장 낮은 것을 고른다. */
export function qrGrid(text: string, mask?: number): Grid {
  const bytes = new TextEncoder().encode(text);
  const version = LEVEL_M.findIndex((_, index) => dataBytes(index + 1) * 8 >= 4 + (index + 1 < 10 ? 8 : 16) + bytes.length * 8) + 1;
  if (version === 0) throw new Error("QR 코드에 담기에는 글이 너무 길어요.");
  const { grid, reserved } = frame(version);
  fill(grid, reserved, codewords(bytes, version));
  const size = grid.length;
  const masked = (index: number) => {
    const result = grid.map((row, y) => row.map((dark, x) => (reserved[y][x] ? dark : dark !== MASKS[index](x, y))));
    drawFormat((x, y, dark) => { result[y][x] = dark; }, size, index);
    return result;
  };
  if (mask !== undefined) return masked(mask);
  return MASKS.map((_, index) => masked(index)).reduce((best, next) => (penalty(next) < penalty(best) ? next : best));
}
