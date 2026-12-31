// Load the embedded hotspot tool's own scripts in their actual document order.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'

const folder = 'wifi-qr/generator/'
const html = readFileSync(folder + 'hotspot.html', 'utf8')
function openTool(omit) {
  let focused
  function field(id) {
    const events = {}
    return {
      id, value: '', textContent: '', innerHTML: '', attributes: {},
      addEventListener(type, cb) { (events[type] ||= []).push(cb) },
      emit(type) { for (const cb of events[type] ?? []) cb() },
      setAttribute(k, v) { this.attributes[k] = v },
      removeAttribute(k) { delete this.attributes[k] },
      replaceChildren() { this.innerHTML = '' },
      focus() { focused = this },
      reportValidity() { return Boolean(this.value) }
    }
  }
  const fields = Object.fromEntries([...html.matchAll(/ id="(\w+)"/g)].map(([, id]) => [id, field(id)]))
  fields.entry.hidden = false
  fields.result.hidden = fields.generate.disabled = true
  const context = { document: { getElementById: id => fields[id] }, TextEncoder, ...field('window') }
  context.window = context
  for (const [, file] of html.matchAll(/<script defer src="\.\/([\w-]+\.js)"/g)) {
    if (file !== omit) runInNewContext(readFileSync(folder + file, 'utf8'), context)
  }
  return { ...fields, page: context, focused: () => focused }
}

const { phone, secret, code, generate, entry, result, error, clear, page, focused } = openTool()
assert.equal(generate.disabled, false)
function submit(name, sample) {
  phone.value = name
  secret.value = sample
  generate.emit('click')
}
for (const name of ['   ', 'x'.repeat(33), 'س'.repeat(16) + 'x', 'Example-' + '🌍'.repeat(7), 'A\u007fB']) {
  submit(name, 'Example-only')
  assert.equal(result.hidden, true, 'An unusable network name must never produce a code')
  assert.equal(code.innerHTML, '')
  assert.ok(error.textContent)
  assert.equal(focused(), phone)
  assert.equal(phone.attributes['aria-invalid'], 'true')
  phone.emit('input')
  assert.equal(error.textContent, '')
  assert.equal(phone.attributes['aria-invalid'], undefined)
}
for (const sample of ['1234567', ' '.repeat(8), 'q'.repeat(65), 'abcdefghê', '1234567\u007f']) {
  submit('Example', sample)
  assert.equal(result.hidden, true)
  assert.equal(code.innerHTML, '')
  assert.equal(focused(), secret)
  assert.ok(error.textContent)
  secret.emit('input')
  assert.equal(error.textContent, '')
}
for (const name of ['س'.repeat(16), 'Example-' + '🌍'.repeat(6), ' Sam’s : iPhone; ', 'x'.repeat(32)]) {
  submit(name, 'Sample-only')
  assert.match(code.innerHTML, /<svg/)
  assert.equal(entry.hidden, true)
  assert.equal(phone.value + secret.value, '')
  assert.equal(focused(), clear)
  clear.emit('click')
  assert.equal(entry.hidden, false)
  assert.equal(code.innerHTML, '')
  assert.equal(focused(), phone)
}
submit('Example', 'Example-only')
page.emit('pagehide')
assert.equal(entry.hidden, false)
assert.equal(code.innerHTML, '')
for (const file of ['network.js', 'qr.js']) {
  const tool = openTool(file)
  assert.equal(tool.generate.disabled, true)
  assert.ok(tool.error.textContent)
}
console.log('Hotspot name, example, error recovery, clearing and script availability checks passed.')
