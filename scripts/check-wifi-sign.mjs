// Run the real form handlers offline. No clipboard access, downloads or network.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'

const folder = 'wifi-qr/generator/'
const html = readFileSync(folder + 'index.html', 'utf8')
function field(id) {
  const events = {}
  return {
    id, value: '', style: {}, classList: { toggle() {} },
    setCustomValidity(value) { this.error = value },
    setAttribute() {},
    addEventListener(type, cb) { (events[type] ||= []).push(cb) },
    emit(type) { for (const cb of events[type] ?? []) cb() }
  }
}
const fields = Object.fromEntries([...html.matchAll(/ id="(\w+)"/g)].map(([, id]) => [id, field(id)]))
const window = field('window')
const document = { getElementById: id => fields[id], querySelectorAll: () => [] }
const context = { globalThis: window, window, document, URLSearchParams, TextEncoder, location: { search: '' }, clearTimeout() {}, setTimeout() {} }
fields.security.value = 'WPA'
let copied, printCount = 0
context.navigator = { clipboard: { async writeText(text) { copied = text } } }
window.print = () => { printCount++ }
for (const name of ['qr.js', 'network.js', 'sign.js']) {
  runInNewContext(readFileSync(folder + name, 'utf8'), context)
}
const actions = [fields.btnPrint, fields.btnCopy, fields.btnPng, fields.btnSvg]
function check(name, valid) {
  fields.ssid.value = name
  fields.ssid.emit('input')
  for (const button of actions) assert.equal(button.disabled, !valid, button.id + ' for ' + JSON.stringify(name))
}
assert.ok(actions.every(button => button.disabled))
fields.password.value = 'SampleOnly-qa'
for (const valid of ['A'.repeat(32), 'ت'.repeat(16), '🚪'.repeat(8), 'e\u0301'.repeat(10) + 'ab', ' Guest Wi-Fi ']) {
  check(valid, true)
  fields.btnCopy.emit('click')
  assert.equal(copied, `WIFI:T:WPA;S:${valid};P:SampleOnly-qa;;`)
  check('', false)
}
for (const invalid of [' ', '\t', 'a\x7fb', 'A'.repeat(33), 'ت'.repeat(17), 'ت'.repeat(16) + 'A', '🚪'.repeat(9)]) {
  check(invalid, false)
  assert.ok(fields.ssid.error)
}
fields.security.value = 'nopass'
fields.hiddenNet.checked = true
fields.showCreds.checked = false
check('شبكة;QA:5', true)
fields.btnCopy.emit('click')
assert.equal(copied, 'WIFI:T:nopass;S:شبكة\\;QA\\:5;P:;H:true;;')
fields.btnPrint.emit('click')
assert.equal(printCount, 1)
fields.ssid.value = '' // Simulate restored fields without an input event.
window.emit('beforeprint')
fields.btnPrint.emit('click')
assert.equal(printCount, 1)
assert.ok(actions.every(button => button.disabled))
for (const [security, password, valid] of [
  ['WPA', '', false], ['WPA', 'short', false], ['WPA', 'a'.repeat(64), true],
  ['WPA', 'إ'.repeat(32), false], ['WEP', 'abcde', true], ['WEP', '11111!', false],
  ['WEP', '0123456789', true], ['nopass', '', true]
]) {
  fields.security.value = security
  fields.password.value = password
  check('QA', valid)
}
console.log('Wi-Fi sign validation, print recovery, exact payloads and export controls passed.')
