// news-image-20261128 — "The World in One Day"
// A code-drawn newspaper front page summing up Saturday 28 November 2026.
// Own PNG encoder (zlib deflate + hand-written CRC32) and own 5x7 bitmap font.
// Node 22, stdlib only, no network, fully deterministic.

import * as fs from "node:fs";
import * as path from "node:path";
import * as zlib from "node:zlib";

const W = 1024;
const H = 1024;

const PAPER: [number, number, number] = [247, 242, 231];
const INK: [number, number, number] = [22, 22, 22];
const RED: [number, number, number] = [176, 32, 32];
const GRAY: [number, number, number] = [96, 92, 84];
const LIGHT: [number, number, number] = [214, 206, 190];

// ---------------------------------------------------------------- font (5x7, hand-drawn)
const GLYPHS: Record<string, string[]> = {
  A: ["01110", "10001", "10001", "11111", "10001", "10001", "10001"],
  B: ["11110", "10001", "10001", "11110", "10001", "10001", "11110"],
  C: ["01110", "10001", "10000", "10000", "10000", "10001", "01110"],
  D: ["11110", "10001", "10001", "10001", "10001", "10001", "11110"],
  E: ["11111", "10000", "10000", "11110", "10000", "10000", "11111"],
  F: ["11111", "10000", "10000", "11110", "10000", "10000", "10000"],
  G: ["01110", "10001", "10000", "10111", "10001", "10001", "01111"],
  H: ["10001", "10001", "10001", "11111", "10001", "10001", "10001"],
  I: ["01110", "00100", "00100", "00100", "00100", "00100", "01110"],
  J: ["00111", "00010", "00010", "00010", "00010", "10010", "01100"],
  K: ["10001", "10010", "10100", "11000", "10100", "10010", "10001"],
  L: ["10000", "10000", "10000", "10000", "10000", "10000", "11111"],
  M: ["10001", "11011", "10101", "10101", "10001", "10001", "10001"],
  N: ["10001", "11001", "10101", "10011", "10001", "10001", "10001"],
  O: ["01110", "10001", "10001", "10001", "10001", "10001", "01110"],
  P: ["11110", "10001", "10001", "11110", "10000", "10000", "10000"],
  Q: ["01110", "10001", "10001", "10001", "10101", "10010", "01101"],
  R: ["11110", "10001", "10001", "11110", "10100", "10010", "10001"],
  S: ["01111", "10000", "10000", "01110", "00001", "00001", "11110"],
  T: ["11111", "00100", "00100", "00100", "00100", "00100", "00100"],
  U: ["10001", "10001", "10001", "10001", "10001", "10001", "01110"],
  V: ["10001", "10001", "10001", "10001", "10001", "01010", "00100"],
  W: ["10001", "10001", "10001", "10101", "10101", "11011", "10001"],
  X: ["10001", "10001", "01010", "00100", "01010", "10001", "10001"],
  Y: ["10001", "10001", "01010", "00100", "00100", "00100", "00100"],
  Z: ["11111", "00001", "00010", "00100", "01000", "10000", "11111"],
  "0": ["01110", "10001", "10011", "10101", "11001", "10001", "01110"],
  "1": ["00100", "01100", "00100", "00100", "00100", "00100", "01110"],
  "2": ["01110", "10001", "00001", "00110", "01000", "10000", "11111"],
  "3": ["11111", "00010", "00100", "00010", "00001", "10001", "01110"],
  "4": ["00010", "00110", "01010", "10010", "11111", "00010", "00010"],
  "5": ["11111", "10000", "11110", "00001", "00001", "10001", "01110"],
  "6": ["00110", "01000", "10000", "11110", "10001", "10001", "01110"],
  "7": ["11111", "00001", "00010", "00100", "01000", "01000", "01000"],
  "8": ["01110", "10001", "10001", "01110", "10001", "10001", "01110"],
  "9": ["01110", "10001", "10001", "01111", "00001", "00010", "01100"],
  " ": ["00000", "00000", "00000", "00000", "00000", "00000", "00000"],
  ".": ["00000", "00000", "00000", "00000", "00000", "01100", "01100"],
  ",": ["00000", "00000", "00000", "00000", "01100", "00100", "01000"],
  "-": ["00000", "00000", "00000", "01110", "00000", "00000", "00000"],
  ":": ["00000", "01100", "01100", "00000", "01100", "01100", "00000"],
  ";": ["00000", "01100", "01100", "00000", "01100", "00100", "01000"],
  "'": ["00100", "00100", "01000", "00000", "00000", "00000", "00000"],
  "(": ["00010", "00100", "01000", "01000", "01000", "00100", "00010"],
  ")": ["01000", "00100", "00010", "00010", "00010", "00100", "01000"],
  "!": ["00100", "00100", "00100", "00100", "00100", "00000", "00100"],
  "?": ["01110", "10001", "00001", "00010", "00100", "00000", "00100"],
  "%": ["11001", "11010", "00010", "00100", "01000", "01011", "10011"],
  $: ["00100", "01111", "10100", "01110", "00101", "11110", "00100"],
  "/": ["00001", "00010", "00010", "00100", "01000", "01000", "10000"],
  "&": ["01100", "10010", "10100", "01000", "10101", "10010", "01101"],
  "+": ["00000", "00100", "00100", "11111", "00100", "00100", "00000"],
  "=": ["00000", "00000", "11111", "00000", "11111", "00000", "00000"],
};

// ---------------------------------------------------------------- canvas
const px = Buffer.alloc(W * H * 3);

function fillAll(c: [number, number, number]): void {
  for (let i = 0; i < W * H; i++) {
    px[i * 3] = c[0];
    px[i * 3 + 1] = c[1];
    px[i * 3 + 2] = c[2];
  }
}

function rect(x: number, y: number, w: number, h: number, c: [number, number, number]): void {
  const x0 = Math.max(0, x);
  const y0 = Math.max(0, y);
  const x1 = Math.min(W, x + w);
  const y1 = Math.min(H, y + h);
  for (let yy = y0; yy < y1; yy++) {
    for (let xx = x0; xx < x1; xx++) {
      const i = (yy * W + xx) * 3;
      px[i] = c[0];
      px[i + 1] = c[1];
      px[i + 2] = c[2];
    }
  }
}

function hline(x: number, y: number, w: number, thick: number, c: [number, number, number]): void {
  rect(x, y, w, thick, c);
}

function vline(x: number, y: number, h: number, thick: number, c: [number, number, number]): void {
  rect(x, y, thick, h, c);
}

// ---------------------------------------------------------------- text
function textWidth(s: string, scale: number): number {
  if (s.length === 0) return 0;
  return s.length * 6 * scale - scale;
}

function drawText(x: number, y: number, s: string, scale: number, c: [number, number, number]): void {
  let cx = x;
  for (const ch of s) {
    const g = GLYPHS[ch] ?? GLYPHS["?"];
    for (let r = 0; r < 7; r++) {
      const row = g[r];
      for (let col = 0; col < 5; col++) {
        if (row[col] === "1") {
          rect(cx + col * scale, y + r * scale, scale, scale, c);
        }
      }
    }
    cx += 6 * scale;
  }
}

function drawTextCentered(cx: number, y: number, s: string, scale: number, c: [number, number, number]): void {
  drawText(cx - Math.floor(textWidth(s, scale) / 2), y, s, scale, c);
}

// ---------------------------------------------------------------- PNG encoder
const CRC_TABLE: number[] = (() => {
  const t: number[] = new Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();

function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type: string, data: Buffer): Buffer {
  const out = Buffer.alloc(12 + data.length);
  out.writeUInt32BE(data.length, 0);
  out.write(type, 4, "ascii");
  data.copy(out, 8);
  const crc = crc32(Buffer.concat([Buffer.from(type, "ascii"), data]));
  out.writeUInt32BE(crc, 8 + data.length);
  return out;
}

function encodePNG(): Buffer {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(W, 0);
  ihdr.writeUInt32BE(H, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // color type RGB
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const raw = Buffer.alloc(H * (1 + W * 3));
  for (let y = 0; y < H; y++) {
    raw[y * (1 + W * 3)] = 0; // filter none
    px.copy(raw, y * (1 + W * 3) + 1, y * W * 3, (y + 1) * W * 3);
  }
  const idat = zlib.deflateSync(raw, { level: 9 });

  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", ihdr),
    chunk("IDAT", idat),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

// ---------------------------------------------------------------- content
interface Story {
  dateline: string;
  headline: string;
  lines: string[];
}

const STORIES: Story[] = [
  {
    dateline: "LOS ANGELES",
    headline: "CALIFORNIA QUAKE",
    lines: [
      "MAG 5.0 QUAKE OFF MANHATTAN",
      "BEACH, SOUTHERN CALIFORNIA.",
      "SECOND SHOCK, DOZENS OF",
      "AFTERSHOCKS. GLASS SHATTERED",
      "AT LAX, DELTA JET ABORTED LANDING.",
    ],
  },
  {
    dateline: "JERUSALEM",
    headline: "ISRAEL UNITY OFFER",
    lines: [
      "NETANYAHU OFFERED RIVAL GADI",
      "EISENKOT FIRST TURN IN ROTATION",
      "UNITY GOVERNMENT, DROPPING",
      "LARGEST-PARTY RULE, CITING",
      "EXISTENTIAL DANGER.",
    ],
  },
  {
    dateline: "KYIV",
    headline: "UKRAINE DRONE NIGHT",
    lines: [
      "AIR DEFENCES REPORTED 162",
      "DRONES INCOMING OVERNIGHT.",
      "STRIKES HIT DNIPRO, BILA",
      "TSERKVA, KREMENCHUK. RESCUE",
      "IN NIZHYN ENDED: SEVEN DEAD.",
    ],
  },
  {
    dateline: "WASHINGTON",
    headline: "BLACK FRIDAY RECORD",
    lines: [
      "US ONLINE SPENDING ROSE 11%",
      "TO RECORD $13.1 BILLION",
      "(ADOBE ANALYTICS), TOPPING",
      "FORECASTS. SHOPPERS BOUGHT",
      "TOYS AND AI GADGETS.",
    ],
  },
  {
    dateline: "PORT STANLEY",
    headline: "FALKLANDS OIL ROW",
    lines: [
      "OIL DISPUTE BACK IN THE",
      "INTERNATIONAL SPOTLIGHT AS",
      "TENSIONS RENEW OVER THE",
      "SOUTH ATLANTIC.",
    ],
  },
  {
    dateline: "LONDON",
    headline: "UK WELFARE CYBERATTACK",
    lines: [
      "CYBERATTACK DISRUPTED BRITAIN'S",
      "WELFARE SERVICES. THE DEPT",
      "FOR WORK AND PENSIONS SAID",
      "SOME BENEFIT AND PENSION",
      "SERVICES WENT OFFLINE.",
    ],
  },
];

// ---------------------------------------------------------------- draw
function drawMasthead(): void {
  drawTextCentered(512, 26, "THE WORLD IN ONE DAY", 5, INK);
  drawTextCentered(512, 76, "SATURDAY 28 NOVEMBER 2026", 3, RED);
  drawTextCentered(512, 106, "SIX STORIES FROM AROUND THE WORLD", 2, GRAY);
  hline(32, 136, 960, 4, INK);
  hline(32, 144, 960, 2, INK);
}

// Three stacked rules: one thick line, then two thin lines, for a heavier
// close under the footer. Total height 8px (3 + 2 gap + 1 + 2 gap + 1).
function drawTripleRule(x: number, y: number, w: number, c: [number, number, number]): void {
  hline(x, y, w, 3, c);
  hline(x, y + 5, w, 1, c);
  hline(x, y + 8, w, 1, c);
}

function drawBlock(bx: number, by: number, bw: number, s: Story): void {
  // red square bullet + dateline
  rect(bx, by + 2, 10, 10, RED);
  drawText(bx + 18, by, s.dateline, 2, RED);
  // headline
  drawText(bx, by + 26, s.headline, 3, INK);
  // thin rule under headline
  hline(bx, by + 56, bw, 2, LIGHT);
  // body lines — 22px pitch for a touch more air between lines
  let ly = by + 68;
  for (const line of s.lines) {
    drawText(bx, ly, line, 2, INK);
    ly += 22;
  }
}

function draw(): void {
  fillAll(PAPER);
  drawMasthead();

  const margin = 32;
  const gap = 16;
  const colW = Math.floor((W - margin * 2 - gap) / 2); // 472
  const rowH = 268;
  const rowGap = 16;
  const topY = 168;

  for (let i = 0; i < STORIES.length; i++) {
    const col = i % 2;
    const row = Math.floor(i / 2);
    const bx = margin + col * (colW + gap);
    const by = topY + row * (rowH + rowGap);
    drawBlock(bx, by, colW, STORIES[i]);
    // column divider between the two columns
    if (col === 0) {
      vline(bx + colW + Math.floor(gap / 2), by, rowH - 8, 1, LIGHT);
    }
    // row divider under each row except the last
    if (row < 2) {
      hline(margin, by + rowH - 2, W - margin * 2, 1, LIGHT);
    }
  }

  // footer
  const footerY = topY + 3 * rowH + 2 * rowGap - 2; // 168 + 804 + 32 - 2 = 1002
  drawTextCentered(512, footerY, "COMPILED FROM WORLD NEWS REPORTS", 1, GRAY);
  drawTripleRule(32, footerY + 11, W - 64, INK);
}

// ---------------------------------------------------------------- main
function main(): void {
  draw();
  const png = encodePNG();
  const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "out";
  fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(path.join(outDir, "entry.png"), png);
}

main();
