// Shared by scripts/fetch-icons.mjs and the catalogue tests.

/** Pixel width of a PNG or ICO (largest image inside it); null for formats we can't read cheaply. */
export function iconWidth(bytes, ext) {
  if (ext === 'png') return bytes.readUInt32BE(16)
  if (ext === 'ico') {
    let max = 0
    for (let i = 0; i < bytes.readUInt16LE(4); i++) max = Math.max(max, bytes[6 + i * 16] || 256)
    return max
  }
  return null
}
