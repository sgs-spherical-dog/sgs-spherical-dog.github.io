const prefix = "SGS1-";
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
  if (count < minSeats || count > maxSeats || seatIds.some(id => !Number.isInteger(id) || id < 0 || id > 65535)) {
    throw new Error("Invalid lineup");
  }
  const checksumOffset = 1 + count * 2;
  const bytes = new Uint8Array(checksumOffset + 2);
  const view = new DataView(bytes.buffer);
  bytes[0] = count;
  seatIds.forEach((id, index) => view.setUint16(1 + index * 2, id));
  view.setUint16(checksumOffset, checksum(bytes.subarray(0, checksumOffset)));
  return prefix + base64url(bytes);
}

export function decodeShareCode(text) {
  const code = text.replace(/\s/g, "");
  if (!code.startsWith(prefix)) throw new Error("Unsupported share code");
  const encoded = code.slice(prefix.length);
  if (!/^[A-Za-z0-9_-]{10,31}$/.test(encoded)) throw new Error("Invalid share code");
  const bytes = Uint8Array.from(atob(encoded.replace(/-/g, "+").replace(/_/g, "/")), char => char.charCodeAt(0));
  const count = bytes[0];
  const checksumOffset = 1 + count * 2;
  if (count < minSeats || count > maxSeats || bytes.length !== checksumOffset + 2 || base64url(bytes) !== encoded) {
    throw new Error("Invalid share code");
  }
  const view = new DataView(bytes.buffer);
  if (view.getUint16(checksumOffset) !== checksum(bytes.subarray(0, checksumOffset))) {
    throw new Error("Invalid share code checksum");
  }
  return Array.from({length: count}, (_, index) => view.getUint16(1 + index * 2));
}
