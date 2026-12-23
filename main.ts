// Corgi astronaut slurping ramen in zero gravity.
// One 1024x1024 PNG, drawn pixel by pixel, written to /output/entry.png.
// The gag: lunch refuses to stay in the cup, and the corgi could not be happier.

import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { deflateSync } from "node:zlib";

const W = 1024;
const H = 1024;
const px = new Uint8Array(W * H * 3);
type RGB = [number, number, number];
let clip: ((x: number, y: number) => boolean) | null = null;

function set(x: number, y: number, c: RGB, a = 1): void {
  x = Math.round(x); y = Math.round(y);
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  if (clip && !clip(x, y)) return;
  const i = (y * W + x) * 3;
  px[i] = Math.round(px[i] * (1 - a) + c[0] * a);
  px[i + 1] = Math.round(px[i + 1] * (1 - a) + c[1] * a);
  px[i + 2] = Math.round(px[i + 2] * (1 - a) + c[2] * a);
}
function rect(x: number, y: number, w: number, h: number, c: RGB, a = 1): void {
  for (let j = Math.round(y); j < y + h; j++) for (let i = Math.round(x); i < x + w; i++) set(i, j, c, a);
}
function ellipse(cx: number, cy: number, rx: number, ry: number, c: RGB, a = 1): void {
  for (let j = Math.floor(cy - ry); j <= cy + ry; j++)
    for (let i = Math.floor(cx - rx); i <= cx + rx; i++)
      if (((i - cx) / rx) ** 2 + ((j - cy) / ry) ** 2 <= 1) set(i, j, c, a);
}
function circle(cx: number, cy: number, r: number, c: RGB, a = 1): void { ellipse(cx, cy, r, r, c, a); }
function ring(cx: number, cy: number, r: number, wdt: number, c: RGB, a = 1): void {
  for (let j = Math.floor(cy - r - wdt); j <= cy + r + wdt; j++)
    for (let i = Math.floor(cx - r - wdt); i <= cx + r + wdt; i++) {
      const d = Math.hypot(i - cx, j - cy);
      if (Math.abs(d - r) <= wdt / 2) set(i, j, c, a);
    }
}
function poly(pts: [number, number][], c: RGB, a = 1): void {
  const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
  for (let j = Math.floor(Math.min(...ys)); j <= Math.max(...ys); j++)
    for (let i = Math.floor(Math.min(...xs)); i <= Math.max(...xs); i++) {
      let inside = false;
      for (let k = 0, l = pts.length - 1; k < pts.length; l = k++) {
        const [xi, yi] = pts[k], [xj, yj] = pts[l];
        if (yi > j !== yj > j && i < ((xj - xi) * (j - yi)) / (yj - yi) + xi) inside = !inside;
      }
      if (inside) set(i, j, c, a);
    }
}
function line(x1: number, y1: number, x2: number, y2: number, wdt: number, c: RGB, a = 1): void {
  const steps = Math.max(2, Math.ceil(Math.hypot(x2 - x1, y2 - y1)));
  for (let i = 0; i <= steps; i++) circle(x1 + ((x2 - x1) * i) / steps, y1 + ((y2 - y1) * i) / steps, wdt / 2, c, a);
}
function curve(pts: [number, number][], wdt: number, c: RGB, a = 1): void {
  for (let s = 0; s < pts.length - 1; s++) line(pts[s][0], pts[s][1], pts[s + 1][0], pts[s + 1][1], wdt, c, a);
}
function arc(cx: number, cy: number, r: number, a0: number, a1: number, wdt: number, c: RGB, a = 1): void {
  const steps = Math.max(8, Math.floor(Math.abs(a1 - a0) * r));
  for (let i = 0; i <= steps; i++) {
    const t = a0 + ((a1 - a0) * i) / steps;
    circle(cx + Math.cos(t) * r, cy + Math.sin(t) * r, wdt / 2, c, a);
  }
}
function rrect(x: number, y: number, w: number, h: number, r: number, c: RGB, a = 1): void {
  rect(x + r, y, w - 2 * r, h, c, a); rect(x, y + r, w, h - 2 * r, c, a);
  for (const [cx, cy] of [[x + r, y + r], [x + w - r, y + r], [x + r, y + h - r], [x + w - r, y + h - r]] as const) circle(cx, cy, r, c, a);
}
// Deterministic scatter for stars / rivets / droplets.
function scatter(seed: number, n: number): [number, number, number][] {
  const out: [number, number, number][] = [];
  let s = seed;
  const rnd = () => { s = (s * 1103515245 + 12345) & 0x7fffffff; return s / 0x7fffffff; };
  for (let i = 0; i < n; i++) out.push([rnd(), rnd(), rnd()]);
  return out;
}

const INK: RGB = [24, 32, 48];
const CREAM: RGB = [255, 243, 219];
const ORANGE: RGB = [238, 145, 58];
const ORANGE_D: RGB = [201, 102, 34];
const SUIT: RGB = [244, 247, 250];
const SUIT_SH: RGB = [188, 203, 220];
const RED: RGB = [224, 66, 60];
const TEAL: RGB = [38, 178, 178];
const NOODLE: RGB = [255, 205, 92];
const BROTH: RGB = [240, 138, 54];

function windowEarth(): void {
  const cx = 742, cy = 292, r = 238;
  circle(cx, cy, r + 26, [104, 126, 150]);
  circle(cx, cy, r + 10, [58, 78, 102]);
  for (let i = 0; i < 16; i++) {
    const t = (i / 16) * Math.PI * 2;
    circle(cx + Math.cos(t) * (r + 18), cy + Math.sin(t) * (r + 18), 7, [210, 224, 238]);
    circle(cx + Math.cos(t) * (r + 18) - 2, cy + Math.sin(t) * (r + 18) - 2, 2, INK);
  }
  clip = (x, y) => Math.hypot(x - cx, y - cy) <= r;
  rect(cx - r, cy - r, r * 2, r * 2, [7, 16, 44]);
  for (const [u, v, w] of scatter(4242, 130)) {
    const x = cx - r + u * r * 2, y = cy - r + v * r * 2;
    circle(x, y, w > 0.92 ? 3 : 1.6, [255, 255, 255], 0.55 + w * 0.45);
  }
  // Earth filling the lower half of the porthole.
  circle(cx - 30, cy + 300, 330, [36, 116, 214]);
  circle(cx - 30, cy + 300, 330, [90, 180, 255], 0.18);
  const land: RGB = [74, 190, 110];
  ellipse(cx - 150, cy + 92, 96, 42, land); ellipse(cx - 88, cy + 128, 70, 54, land);
  ellipse(cx - 196, cy + 130, 44, 30, [96, 204, 120]); ellipse(cx - 60, cy + 84, 40, 26, land);
  ellipse(cx + 96, cy + 78, 108, 46, land); ellipse(cx + 150, cy + 132, 64, 60, [96, 204, 120]);
  ellipse(cx + 42, cy + 118, 46, 30, land); ellipse(cx + 196, cy + 92, 40, 26, land);
  ellipse(cx - 10, cy + 168, 92, 40, land); ellipse(cx - 128, cy + 186, 52, 26, [96, 204, 120]);
  // Night-side shading creeping in from the right limb.
  ellipse(cx + 268, cy + 210, 190, 300, [6, 20, 60], 0.35);
  // Cloud banks: clustered puffs, not flat ovals.
  for (const [x, y, s] of [[-180, 58, 1], [-30, 40, 1.2], [128, 34, 1], [36, 112, 1.25], [-148, 152, 1], [186, 146, 0.85], [-70, 196, 1.1]] as const) {
    ellipse(cx + x, cy + y, 52 * s, 15 * s, [255, 255, 255], 0.82);
    ellipse(cx + x - 30 * s, cy + y + 4, 30 * s, 11 * s, [255, 255, 255], 0.75);
    ellipse(cx + x + 32 * s, cy + y + 3, 34 * s, 12 * s, [255, 255, 255], 0.78);
    ellipse(cx + x + 2, cy + y - 8 * s, 30 * s, 12 * s, [255, 255, 255], 0.85);
  }
  arc(cx - 30, cy + 300, 330, Math.PI * 1.18, Math.PI * 1.82, 10, [150, 220, 255], 0.9);
  clip = null;
  ring(cx, cy, r, 7, [160, 190, 214]);
  arc(cx, cy, r - 34, Math.PI * 1.05, Math.PI * 1.45, 16, [255, 255, 255], 0.16);
}

function corgi(): void {
  // Safety tether curling away to a wall anchor.
  const tether: [number, number][] = [];
  for (let i = 0; i <= 40; i++) {
    const t = i / 40;
    tether.push([238 - t * 150 + Math.sin(t * 9) * 26, 640 + t * 210]);
  }
  curve(tether, 13, RED); curve(tether, 5, [255, 170, 150]);
  circle(84, 862, 26, [104, 126, 150]); circle(84, 862, 12, INK);

  // Backpack life-support box peeking behind the suit.
  rrect(150, 520, 150, 260, 34, TEAL);
  rrect(150, 520, 150, 260, 34, [0, 0, 0], 0.0);
  rect(172, 552, 106, 20, [20, 120, 128]); rect(172, 592, 106, 20, [20, 120, 128]);
  circle(225, 680, 34, CREAM); circle(225, 680, 22, RED); circle(225, 680, 9, CREAM);
  line(205, 525, 168, 420, 10, SUIT_SH); circle(164, 410, 15, RED);

  // Stubby legs and boots, kicked apart mid-float.
  line(320, 790, 238, 892, 86, SUIT); line(470, 790, 566, 884, 86, SUIT);
  ellipse(222, 908, 66, 42, RED); ellipse(584, 900, 66, 42, RED);
  ellipse(222, 922, 66, 24, [150, 36, 38]); ellipse(584, 914, 66, 24, [150, 36, 38]);
  rect(268, 820, 62, 18, TEAL); rect(492, 812, 62, 18, TEAL);

  // Round suit body.
  ellipse(398, 668, 196, 178, SUIT_SH);
  ellipse(392, 656, 196, 178, SUIT);
  ellipse(392, 700, 128, 112, [255, 252, 244]);
  // Chest control panel with chunky buttons and a tiny gauge.
  rrect(318, 588, 150, 104, 18, [52, 74, 102]);
  circle(352, 622, 16, RED); circle(398, 622, 16, [255, 196, 64]); circle(444, 622, 16, TEAL);
  rect(338, 652, 112, 16, [150, 230, 220]); rect(338, 652, 74, 16, [64, 200, 150]);
  // Mission patch: a paw print among stars, on the left of the belly.
  circle(262, 712, 36, [30, 60, 130]); ring(262, 712, 36, 5, [255, 196, 64]);
  ellipse(262, 723, 14, 11, CREAM);
  for (const dx of [-19, -6, 6, 19]) circle(262 + dx, 702 - Math.abs(dx) / 3, 6, CREAM);
  circle(240, 688, 3, [255, 255, 255]); circle(288, 692, 3, [255, 255, 255]);
  rect(300, 742, 190, 20, RED); rect(300, 742, 190, 7, [255, 160, 140]);

  // Left arm drifting up, paw open.
  line(238, 620, 128, 512, 74, SUIT); line(252, 640, 148, 540, 30, SUIT_SH, 0.55);
  circle(118, 498, 46, ORANGE);
  for (const [dx, dy] of [[-30, -28], [0, -40], [30, -28]] as const) circle(118 + dx, 498 + dy, 15, ORANGE);
  ellipse(118, 506, 20, 16, [255, 170, 170]);
  for (const [dx, dy] of [[-30, -30], [0, -42], [30, -30]] as const) circle(118 + dx, 498 + dy, 7, [255, 170, 170]);

  // Head inside the helmet bubble.
  poly([[268, 330], [298, 196], [392, 286]], ORANGE); // ears, safely inside the bubble
  poly([[512, 330], [482, 196], [388, 286]], ORANGE);
  poly([[294, 308], [310, 232], [368, 282]], [255, 176, 168]);
  poly([[486, 308], [470, 232], [412, 282]], [255, 176, 168]);
  ellipse(390, 398, 158, 138, ORANGE);
  ellipse(390, 452, 104, 82, CREAM); // white muzzle blaze
  ellipse(390, 372, 52, 92, CREAM);
  ellipse(300, 452, 34, 22, [255, 150, 140], 0.75); // blush
  ellipse(480, 452, 34, 22, [255, 150, 140], 0.75);
  // Blissful closed eyes, arcs curving up.
  arc(322, 398, 30, Math.PI * 1.08, Math.PI * 1.92, 13, INK);
  arc(458, 398, 30, Math.PI * 1.08, Math.PI * 1.92, 13, INK);
  ellipse(390, 446, 30, 21, INK); // nose
  ellipse(380, 438, 10, 6, [255, 255, 255], 0.85);
  // Open slurping mouth with tongue.
  ellipse(452, 492, 34, 27, [110, 34, 44]);
  ellipse(458, 506, 22, 13, [255, 130, 150]);
  arc(390, 470, 44, Math.PI * 0.15, Math.PI * 0.62, 8, INK);
  // Helmet glass over everything, plus collar ring.
  circle(390, 382, 212, [190, 230, 255], 0.13);
  ring(390, 382, 212, 13, [214, 232, 246]);
  arc(390, 382, 178, Math.PI * 1.12, Math.PI * 1.5, 20, [255, 255, 255], 0.5);
  arc(390, 382, 196, Math.PI * 0.12, Math.PI * 0.4, 12, [255, 255, 255], 0.28);
  ellipse(390, 572, 114, 23, [104, 126, 150]);
  ellipse(390, 565, 114, 19, SUIT_SH);
  ellipse(390, 561, 92, 13, SUIT);
}

function ramen(): void {
  // Noodle strands rising from cup to mouth, wavy in zero-g.
  for (let s = 0; s < 7; s++) {
    const pts: [number, number][] = [];
    const x0 = 646 + s * 17, x1 = 452 + (s - 3) * 7;
    for (let i = 0; i <= 24; i++) {
      const t = i / 24;
      pts.push([x0 + (x1 - x0) * t + Math.sin(t * 11 + s * 1.7) * 17 * Math.sin(t * Math.PI),
        668 + (492 - 668) * t]);
    }
    curve(pts, 9, s % 2 ? NOODLE : [255, 224, 138]);
  }
  // A few escaped strands drifting on their own.
  for (const [cx, cy, ph] of [[838, 430, 0], [168, 300, 2], [880, 812, 4]] as const) {
    const pts: [number, number][] = [];
    for (let i = 0; i <= 20; i++) pts.push([cx - 62 + i * 6.2, cy + Math.sin(i / 3 + ph) * 18]);
    curve(pts, 8, NOODLE);
  }
  // Right arm reaching out, paw gripping the chopsticks.
  line(548, 636, 640, 574, 72, SUIT);
  // Chopsticks: long pair gripped by the paw, tips in the noodle bundle.
  line(566, 472, 706, 690, 11, [146, 88, 44]);
  line(606, 456, 744, 682, 11, [176, 112, 56]);
  line(566, 472, 706, 690, 4, [214, 164, 104]);
  line(606, 456, 744, 682, 4, [232, 190, 128]);
  circle(648, 566, 44, ORANGE);
  for (const [dx, dy] of [[-26, -30], [4, -40], [32, -24]] as const) circle(648 + dx, 566 + dy, 15, ORANGE);
  ellipse(652, 574, 19, 15, [255, 170, 170]);

  // The cup, tilted as it floats, broth surface wobbling.
  poly([[612, 676], [812, 676], [778, 884], [646, 884]], RED);
  poly([[612, 676], [812, 676], [800, 748], [624, 748]], [255, 240, 214]);
  ellipse(712, 676, 100, 30, BROTH);
  ellipse(712, 670, 86, 23, [255, 172, 82]);
  for (let i = 0; i < 6; i++) arc(656 + i * 22, 668, 13, Math.PI, Math.PI * 2, 7, NOODLE);
  ellipse(712, 884, 66, 16, [150, 36, 38]);
  // Cup label: a steaming bowl icon, no words needed.
  circle(712, 800, 44, CREAM);
  poly([[682, 792], [742, 792], [730, 820], [694, 820]], TEAL);
  arc(700, 776, 9, Math.PI * 1.1, Math.PI * 1.9, 6, TEAL);
  arc(724, 776, 9, Math.PI * 1.1, Math.PI * 1.9, 6, TEAL);
  rect(634, 748, 156, 12, [255, 196, 64]);

  // Floating toppings: halved egg, fish cake, scallion rings, broth orbs.
  ellipse(884, 574, 52, 66, CREAM); ellipse(884, 574, 52, 66, [255, 255, 255], 0.35);
  circle(884, 584, 27, [255, 176, 40]); circle(876, 574, 9, [255, 214, 120]);
  circle(524, 118, 36, [255, 250, 244]); ring(524, 118, 25, 9, [255, 140, 170]);
  arc(524, 118, 13, 0, Math.PI * 1.6, 8, [255, 140, 170]);
  // A spare pair of chopsticks drifting off on its own, plus a floating sausage.
  line(64, 736, 176, 682, 9, [176, 112, 56]); line(72, 758, 184, 706, 9, [146, 88, 44]);
  line(908, 258, 958, 308, 34, [214, 110, 92]); line(908, 258, 958, 308, 13, [240, 160, 140]);
  for (const [x, y] of [[556, 300], [916, 700], [96, 430], [820, 150], [300, 120]] as const) {
    ring(x, y, 17, 9, [84, 204, 110]); ring(x, y, 17, 3, [180, 240, 190]);
  }
  for (const [x, y, r] of [[590, 420, 15], [862, 330, 12], [210, 860, 14], [940, 500, 10], [520, 170, 11], [96, 620, 9]] as const) {
    circle(x, y, r, [255, 176, 82], 0.9); circle(x - r / 3, y - r / 3, r / 3, [255, 255, 255], 0.9);
  }
  // Steam curls that forgot which way is up.
  for (const [x, y] of [[668, 612], [756, 600]] as const) {
    const pts: [number, number][] = [];
    for (let i = 0; i <= 16; i++) pts.push([x + Math.sin(i / 2.6) * 14, y - i * 5]);
    curve(pts, 7, [255, 255, 255], 0.55);
  }
}

function scene(): void {
  // Cabin wall, gentle vertical gradient with panel seams.
  for (let y = 0; y < H; y++) {
    const t = y / H;
    rect(0, y, W, 1, [Math.round(34 - 16 * t), Math.round(66 - 26 * t), Math.round(92 - 34 * t)]);
  }
  for (const x of [128, 512, 896]) rect(x, 0, 4, H, [16, 34, 52], 0.55);
  for (const y of [128, 896]) rect(0, y, W, 4, [16, 34, 52], 0.55);
  for (const [u, v] of scatter(777, 60)) circle(20 + u * 984, 20 + v * 984, 3, [140, 170, 196], 0.5);
  // Ceiling light strip and floor warning stripes.
  rrect(56, 40, 360, 30, 15, [220, 246, 255]); rrect(56, 40, 360, 12, 6, [255, 255, 255]);
  for (let i = 0; i < 9; i++) poly([[i * 128, 1024], [i * 128 + 64, 1024], [i * 128 + 96, 972], [i * 128 + 32, 972]], i % 2 ? [255, 196, 64] : INK);
  // Wall control panel, bottom right, blinking away.
  rrect(856, 884, 132, 76, 12, [52, 74, 102]);
  circle(884, 912, 11, RED); circle(922, 912, 11, TEAL); circle(960, 912, 11, [255, 196, 64]);
  rect(876, 936, 92, 10, [150, 230, 220]);

  windowEarth();
  corgi();
  ramen();
  // Sparkles of pure lunch joy.
  for (const [x, y, r] of [[560, 240, 20], [120, 180, 15], [950, 620, 16], [470, 930, 14]] as const) {
    poly([[x, y - r], [x + r / 4, y - r / 4], [x + r, y], [x + r / 4, y + r / 4], [x, y + r], [x - r / 4, y + r / 4], [x - r, y], [x - r / 4, y - r / 4]], [255, 226, 130]);
  }
}

// --- minimal PNG encoder (RGB, filter 0 rows, zlib via node:zlib) ---
const CRC_TABLE = new Int32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  CRC_TABLE[n] = c;
}
function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (const b of buf) c = CRC_TABLE[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type: string, data: Buffer): Buffer {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(body));
  return Buffer.concat([len, body, crc]);
}
function encodePng(): Buffer {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(W, 0); ihdr.writeUInt32BE(H, 4);
  ihdr[8] = 8; ihdr[9] = 2;
  const raw = Buffer.alloc(H * (1 + W * 3));
  for (let y = 0; y < H; y++) {
    raw[y * (1 + W * 3)] = 0;
    Buffer.from(px.buffer, y * W * 3, W * 3).copy(raw, y * (1 + W * 3) + 1);
  }
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk("IHDR", ihdr),
    chunk("IDAT", deflateSync(raw, { level: 9 })),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

scene();
const png = encodePng();
if (png.length > 1024 * 1024) throw new Error(`png too big: ${png.length}`);
const outDir = process.argv[2] ?? "/output";
mkdirSync(outDir, { recursive: true });
writeFileSync(join(outDir, "entry.png"), png);
console.log(`wrote ${W}x${H} png, ${png.length} bytes`);
