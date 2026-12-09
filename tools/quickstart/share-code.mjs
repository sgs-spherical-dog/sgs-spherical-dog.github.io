const legacyPrefix = "SGS1-";
const hiddenPrefix = "SGS2-";
const minSeats = 2;
const maxSeats = 10;

function checksum(bytes) {
  let crc = 0xffff;
  for (const byte of bytes) {
    crc ^= byte << 8;
    for (let bit = 0; bit < 8; bit++) {
      crc = ((crc << 1) ^ (crc & 0x8000 ? 0x1021 : 0)) & 0xffff;
    }
  }
  return crc;
}

function base64url(bytes) {
  return btoa(String.fromCharCode(...bytes)).replace(/=+$/, "").replace(/\+/g, "-").replace(/\//g, "_");
}

export function encodeShareCode(seatIds) {
  const count = seatIds.length;
  if (count < minSeats || count > maxSeats || seatIds.some(id => id !== null && (!Number.isInteger(id) || id < 0 || id > 65535))) {
    throw new Error("Invalid lineup");
  }
  // Null marks a hidden seat. Its identity field stays zero, just as it does for an empty seat.
  const hiddenSeats = seatIds.reduce((mask, id, index) => id === null ? mask | (1 << index) : mask, 0);
  const seatOffset = hiddenSeats ? 3 : 1;
  const checksumOffset = seatOffset + count * 2;
  const bytes = new Uint8Array(checksumOffset + 2);
  const view = new DataView(bytes.buffer);
  bytes[0] = count;
  if (hiddenSeats) view.setUint16(1, hiddenSeats);
  seatIds.forEach((id, index) => view.setUint16(seatOffset + index * 2, id ?? 0));
  view.setUint16(checksumOffset, checksum(bytes.subarray(0, checksumOffset)));
  return (hiddenSeats ? hiddenPrefix : legacyPrefix) + base64url(bytes);
}

export function decodeShareCode(text) {
  const code = text.replace(/\s/g, "");
  const hasHiddenSeats = code.startsWith(hiddenPrefix);
  const prefix = hasHiddenSeats ? hiddenPrefix : legacyPrefix;
  if (!code.startsWith(prefix)) throw new Error("Unsupported share code");
  const encoded = code.slice(prefix.length);
  if (!/^[A-Za-z0-9_-]{10,34}$/.test(encoded)) throw new Error("Invalid share code");
  const bytes = Uint8Array.from(atob(encoded.replace(/-/g, "+").replace(/_/g, "/")), char => char.charCodeAt(0));
  const count = bytes[0];
  const seatOffset = hasHiddenSeats ? 3 : 1;
  const checksumOffset = seatOffset + count * 2;
  if (count < minSeats || count > maxSeats || bytes.length !== checksumOffset + 2 || base64url(bytes) !== encoded) {
    throw new Error("Invalid share code");
  }
  const view = new DataView(bytes.buffer);
  if (view.getUint16(checksumOffset) !== checksum(bytes.subarray(0, checksumOffset))) {
    throw new Error("Invalid share code checksum");
  }
  const hiddenSeats = hasHiddenSeats ? view.getUint16(1) : 0;
  if (hasHiddenSeats && (hiddenSeats === 0 || hiddenSeats >= (1 << count))) {
    throw new Error("Invalid hidden seats");
  }
  return Array.from({length: count}, (_, index) => {
    const id = view.getUint16(seatOffset + index * 2);
    if (!(hiddenSeats & (1 << index))) return id;
    if (id !== 0) throw new Error("Invalid hidden seat identity");
    return null;
  });
}
