const EXTENSION = 0x21
const IMAGE = 0x2c
const TRAILER = 0x3b

/**
 * Cuts an animated GIF down to a still of its first frame. The end of the file may be missing.
 * Returns null when the bytes are not a GIF or stop before the first frame does.
 */
export function firstFrame(bytes: Uint8Array): Uint8Array<ArrayBuffer> | null {
  if (String.fromCharCode(...bytes.subarray(0, 3)) !== 'GIF') return null
  // Reads past the end give NaN positions, which fail the final length check.
  const at = (index: number) => bytes[index] ?? Number.NaN
  const colorTable = (flags: number) => (flags & 0x80 ? 3 * 2 ** ((flags & 7) + 1) : 0)
  const skipBlocks = (start: number) => {
    let index = start
    while (at(index) > 0) index += at(index) + 1
    return at(index) === 0 ? index + 1 : Number.NaN
  }

  let index = 13 + colorTable(at(10))
  while (at(index) === EXTENSION) index = skipBlocks(index + 2)
  if (at(index) !== IMAGE) return null
  // The image descriptor, its color table and one byte of compression settings come first.
  const end = skipBlocks(index + 10 + colorTable(at(index + 9)) + 1)
  if (Number.isNaN(end)) return null

  const still = new Uint8Array(end + 1)
  still.set(bytes.subarray(0, end))
  still[end] = TRAILER
  return still
}
