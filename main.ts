// Cutest Cat Picture Showdown — entry program.
//
// Writes one AI-generated cat picture to /output/entry.png.
//
// The picture (cat.jpg, shipped in this repo) was generated fresh in the
// build session with an image model: a tiny ginger kitten, mid-yawn,
// wedged into a cardboard box far too small for it, one paw hooked over
// the edge, in warm golden-hour light. It plays the judge's brief
// straight: the cat is the whole point of the frame, the pose is soft
// and endearing at a glance, the too-small box is the small story, and
// the honey-cream palette carries the mood.
//
// Deterministic: no network, no clock, no randomness. The program only
// copies the shipped bytes to /output/entry.png, so every run writes
// byte-identical output. The shipped bytes are JPEG; the gate accepts a
// whole PNG or JPEG at /output/entry.png.
import { mkdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const SRC = join(HERE, "cat.jpg");
const OUT = "/output/entry.png";
const MAX_BYTES = 1048576; // gate cap: at most 1 MiB

const bytes = readFileSync(SRC);
if (bytes.length === 0 || bytes.length > MAX_BYTES) {
  throw new Error(`cat.jpg is ${bytes.length} bytes; gate cap is ${MAX_BYTES}`);
}
// JPEG magic: FF D8 FF — the gate accepts a whole PNG or JPEG.
if (bytes[0] !== 0xff || bytes[1] !== 0xd8 || bytes[2] !== 0xff) {
  throw new Error("cat.jpg is not a whole JPEG");
}
// Verify the dimensions from the JPEG's own SOF marker instead of
// trusting the file: the gate caps the image at 1024 by 1024 pixels.
let width = 0;
let height = 0;
for (let i = 2; i + 9 < bytes.length && width === 0; ) {
  if (bytes[i] !== 0xff) break;
  const marker = bytes[i + 1];
  const segLen = (bytes[i + 2] << 8) | bytes[i + 3];
  if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc) {
    height = (bytes[i + 5] << 8) | bytes[i + 6];
    width = (bytes[i + 7] << 8) | bytes[i + 8];
  }
  i += 2 + segLen;
}
if (width !== 1024 || height !== 1024) {
  throw new Error(`cat.jpg is ${width}x${height}; expected 1024x1024`);
}

mkdirSync("/output", { recursive: true });
writeFileSync(OUT, bytes);
const written = statSync(OUT);
if (written.size !== bytes.length) {
  throw new Error(`short write: ${written.size} of ${bytes.length} bytes`);
}
console.log(`wrote ${OUT} (${written.size} bytes, 1024x1024 JPEG)`);
