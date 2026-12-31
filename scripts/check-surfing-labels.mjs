// Exercise the real canvas renderer with coincident projections and measured text.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'

const SURF = {}
class Vector3 {
  copy(p) { Object.assign(this, p); return this }
  project() { return this }
}
runInNewContext(readFileSync('surfing/js/overlay.js', 'utf8'), {
  window: { SURF }, THREE: { Vector3 }
})

const widths = new Map([
  ['Wind', 38], ['Energy travels this way →', 188], ['One drop of water: it just loops', 228],
  ['Wave base ≈ ½ wavelength — calm below', 302], ['Closest to the peak = priority', 217],
  ['Waits their turn ✓', 134], ['Peak', 36], ['← Peels this way', 123], ['Pocket', 52],
  ['Face', 34], ['Shoulder', 68], ['Lip', 22], ['Barrel', 44], ['Whitewater', 86]
])
const names = [...widths.keys()]
const wind = names.slice(0, 4)
const surfers = names.slice(4, 6)
const anatomy = names.slice(6)

function draw(texts, area, scale, film = false) {
  SURF.safe = area
  SURF.labelArea = area
  const boxes = []
  let corners = []
  const ctx = {
    beginPath() { corners = [] },
    arcTo(x, y) { corners.push([x / scale, y / scale]) },
    measureText(text) { return { width: widths.get(text) * scale } },
    fillText(text, x, y, limit = Infinity) {
      const [[r, t], [, b], [l]] = corners
      const half = Math.min(widths.get(text), limit / scale) / 2
      assert.ok(x / scale - half >= l && x / scale + half <= r)
      assert.ok(y / scale > t && y / scale < b)
      boxes.push({ l, t, r, b, text })
    },
    clearRect() {}, closePath() {}, moveTo() {}, lineTo() {}, arc() {},
    stroke() {}, fill() {}, fillRect() {}, createLinearGradient: () => ({ addColorStop() {} })
  }
  const canvas = { width: 568 * scale, height: 480 * scale, getContext: () => ctx }
  const labels = texts.map(text => ({ text, from: 0, p: { x: 0, y: 0, z: 0 }, a: 1 }))
  labels.push({ text: 'Off camera', from: 0, p: { x: 0, y: 0, z: 2 }, a: 1 })
  const state = { film: { active: film, lb: 0 }, labels, captionIndex: 1, fade: 0 }
  SURF.createOverlay(canvas, {}).draw(state, scale)
  assert.deepEqual(boxes.map(b => b.text), texts)
  return boxes
}

let runs = 0
for (const area of [
  { l: 8, t: 60, r: 312, b: 208 },
  { l: 270, t: 60, r: 560, b: 248 }
]) {
  for (const scale of [0.85, 1, 2]) {
    for (const group of [wind, surfers, anatomy]) {
      const boxes = draw(group, area, scale)
      for (const [i, a] of boxes.entries()) {
        assert.ok(a.l >= area.l - 0.01 && a.r <= area.r + 0.01 && a.t >= area.t - 0.01 && a.b <= area.b + 0.01, a.text)
        assert.ok(a.b - a.t >= 20, a.text)
        for (const b of boxes.slice(i + 1)) {
          assert.ok(a.r <= b.l || b.r <= a.l || a.b <= b.t || b.b <= a.t, a.text + ' covers ' + b.text)
        }
      }
      runs++
    }
  }
}
// A recording has its own fixed layout and ignores the reading panel.
assert.deepEqual(draw(surfers, { l: 8, t: 60, r: 312, b: 208 }, 1, true), draw(surfers, null, 1, true))
console.log(runs, 'label layouts and independent film framing passed.')
