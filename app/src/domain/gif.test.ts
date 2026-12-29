import { firstFrame } from './gif'

const HEADER = [...'GIF89a'].map((c) => c.charCodeAt(0))
// 1 x 1 pixel with a two-color table.
const SCREEN = [1, 0, 1, 0, 0x80, 0, 0, 0, 0, 0, 255, 255, 255]
const CONTROL = [0x21, 0xf9, 4, 0, 10, 0, 0, 0]
const FRAME = [0x2c, 0, 0, 0, 0, 1, 0, 1, 0, 0, 2, 2, 0x44, 1, 0]
const START = [...HEADER, ...SCREEN, ...CONTROL, ...FRAME]

describe('firstFrame', () => {
  it('keeps only the first frame of an animation', () => {
    const animation = new Uint8Array([...START, ...CONTROL, ...FRAME, 0x3b])
    expect([...(firstFrame(animation) ?? [])]).toEqual([...START, 0x3b])
  })

  it('works when the rest of the file is missing', () => {
    const partial = new Uint8Array([...START, ...CONTROL.slice(0, 3)])
    expect([...(firstFrame(partial) ?? [])]).toEqual([...START, 0x3b])
  })

  it('gives up when the first frame is cut off at any point', () => {
    for (let length = 0; length < START.length; length++) {
      expect(firstFrame(new Uint8Array(START.slice(0, length)))).toBeNull()
    }
  })

  it('rejects other files', () => {
    expect(firstFrame(new TextEncoder().encode('<!doctype html><title>Not found'))).toBeNull()
  })
})
