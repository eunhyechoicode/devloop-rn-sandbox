// Packs named pieces into one .youstory file: a fixed-size text header, a JSON index, then the
// uncompressed pieces back to back.
import { createHash } from 'node:crypto';
import { Buffer } from 'node:buffer';

const HEADER_SIZE = 4096;
const HEADER_FIRST_LINE = 'YOUSTORY/1 play';
const HEADER_NUMBER_DIGITS = 12;
const HEADER_PADDING = ' ';
const PACK_VERSION = 1;
const MANIFEST_NAME = 'manifest.json';
export const STORY_NAME = 'story.json';
const TRACK_ID = 'en';
export const TEXT_TRACK_NAME = `tracks/${TRACK_ID}/text.json`;

// The order of the piece kinds in the file; a name that matches none of them is refused.
const PIECE_KINDS = [
  (name) => name === MANIFEST_NAME,
  (name) => name === STORY_NAME,
  (name) => /^timeline\/[^/]+\.json$/.test(name),
  (name) => name === TEXT_TRACK_NAME,
  (name) => /^media\/video\/[^/]+\.mp4$/.test(name),
];

const kindRank = (name) => {
  const rank = PIECE_KINDS.findIndex((matches) => matches(name));
  if (rank === -1) throw new Error(`unknown piece name: ${name}`);
  return rank;
};

const orderPieces = (pieces) =>
  [...pieces].sort(
    (first, second) =>
      kindRank(first.name) - kindRank(second.name) || first.name.localeCompare(second.name),
  );

const sha256 = (bytes) => createHash('sha256').update(bytes).digest('hex');

// The manifest lists every piece but itself in `blobs`, with its SHA-256 and size.
const buildManifest = (titleEn, pieces) => {
  const blobs = {};
  for (const piece of orderPieces(pieces)) {
    blobs[piece.name] = { sha256: sha256(piece.bytes), size: piece.bytes.length };
  }
  const manifest = {
    format: '1.0',
    kind: 'play',
    title: { en: titleEn },
    entry: STORY_NAME,
    tracks: [{ id: TRACK_ID, kinds: ['text'], default: true }],
    blobs,
  };
  return { name: MANIFEST_NAME, bytes: Buffer.from(JSON.stringify(manifest), 'utf8') };
};

const encodeIndex = (entries) =>
  Buffer.from(JSON.stringify({ pack: PACK_VERSION, entries }), 'utf8');

const placePieces = (pieces, firstOffset) => {
  let offset = firstOffset;
  return pieces.map((piece) => {
    const entry = { name: piece.name, offset, size: piece.bytes.length };
    offset += piece.bytes.length;
    return entry;
  });
};

// The piece offsets depend on the index's own length, which depends on the offsets' digits:
// repeat until the length no longer changes.
const settleIndex = (pieces) => {
  let indexBytes = encodeIndex(placePieces(pieces, HEADER_SIZE));
  for (;;) {
    const settled = encodeIndex(placePieces(pieces, HEADER_SIZE + indexBytes.length));
    if (settled.length === indexBytes.length) return settled;
    indexBytes = settled;
  }
};

const padNumber = (value) => String(value).padStart(HEADER_NUMBER_DIGITS, '0');

const buildHeader = (indexLength) => {
  const indexLine = `index ${padNumber(HEADER_SIZE)} ${padNumber(indexLength)}`;
  const text = Buffer.from(`${HEADER_FIRST_LINE}\n${indexLine}\n`, 'utf8');
  return Buffer.concat([text, Buffer.alloc(HEADER_SIZE - text.length, HEADER_PADDING)]);
};

// Returns the bytes of one .youstory file holding a new manifest.json and the given pieces.
export const packYoustory = (titleEn, pieces) => {
  const ordered = orderPieces([buildManifest(titleEn, pieces), ...pieces]);
  const indexBytes = settleIndex(ordered);
  return Buffer.concat([
    buildHeader(indexBytes.length),
    indexBytes,
    ...ordered.map((piece) => piece.bytes),
  ]);
};
