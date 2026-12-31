// Exercise the chapter button before the first in-water interaction.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'

const handlers = {}
const SURF = {}
const context = {
  window: { SURF },
  matchMedia: () => ({ matches: false }),
  addEventListener(name, callback) { handlers[name] = callback }
}
for (const name of ['gameInput', 'gameHud']) {
  runInNewContext(readFileSync('surfing/js/' + name + '.js', 'utf8'), context)
}
const input = SURF.gameInput = SURF.createGameInput({ addEventListener() {} })
function ready(width, height, area) {
  const calls = []
  const ctx = {
    save() {}, restore() {},
    measureText(text) { return { width: text.length * parseFloat(this.font.match(/(\S+)px/)[1]) / 2 } },
    fillText(text, x, y, limit) { calls.push({ text, x, y, limit }) }
  }
  SURF.safe = area
  SURF.drawGameHud(ctx, { game: { state: 'ready' } }, 1, width, height)
  const [title, prompt] = calls
  assert.equal(title.text, 'Here comes a set.')
  for (const line of [title, prompt]) {
    assert.ok(line.x - line.limit / 2 >= (area?.l ?? 0))
    assert.ok(line.x + line.limit / 2 <= (area?.r ?? width))
    assert.ok(line.y > (area?.t ?? 0) && line.y < (area?.b ?? height))
  }
  return prompt.text
}
assert.equal(ready(1366, 800, null), 'Press Space to paddle in')
handlers.pointerdown({ pointerType: 'touch' })
assert.equal(ready(375, 667, { l: 8, r: 367, t: 148, b: 470 }), 'Tap to paddle in')
assert.equal(ready(667, 375, { l: 313, r: 659, t: 110, b: 300 }), 'Tap to paddle in')
handlers.keydown({ code: 'Enter' })
assert.equal(ready(1024, 768, null), 'Press Space to paddle in')
console.log('First tap, keyboard switch and canvas bounds passed.')
