// Test the shipped search handler offline. Pass Apple lookup JSON as an optional
// argument to check every current store title and any displayed version badges.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'

const read = file => readFileSync(file, 'utf8')
const home = read('index.html')
const catalog = read('apps/index.html')
const base = 'https://yoloabdo.com'
const entities = text => text.replaceAll('&amp;', '&').replaceAll('&#x27;', "'")
const plain = text => entities(text.replace(/<[^>]+>/g, ' '))
const sections = new Map()
const cards = []
const heading = /<h2 [^>]+id="([^"]+)">([^<]+)<\/h2>([\s\S]*?)(?=<h2 |<\/main>)/g

for (const [, id, title, body] of catalog.matchAll(heading)) {
    const children = []
    for (const [html, attrs] of body.matchAll(/<article class="app-card"([^>]*)>[\s\S]*?<\/article>/g)) {
        const path = html.match(/class="main" href="([^"]+)"/)[1]
        const storeId = html.match(/apps\.apple\.com\/[^"]*?id(\d+)/)?.[1]
        const aliases = entities(attrs.match(/data-aliases="([^"]+)"/)?.[1] || '')
        const card = {path, storeId, html, dataset: {aliases}, textContent: plain(html)}
        card.querySelector = key => key === 'a.main' ? {href: base + path} : undefined
        children.push(card)
        cards.push(card)
    }
    sections.set(id, {textContent: plain(title), nextElementSibling: {children}})
}

const listed = cards.filter(card => card.storeId)
assert.ok(listed.length > 0)
assert.equal(new Set(listed.map(card => card.storeId)).size, listed.length)
assert.equal(new Set(cards.map(card => card.path)).size, cards.length)
const handlers = {}
const controls = {
    input: {value: '', focus() {}, addEventListener(name, fn) { handlers[name] = fn }},
    button: {addEventListener(name, fn) { handlers[name] = fn }},
    '[role=status]': {}
}
const finder = {
    hidden: true,
    querySelector: key => controls[key],
    closest: () => ({classList: {toggle() {}}})
}
const links = [...sections.keys()].map(id => ({hash: '#' + id}))
const nav = {querySelectorAll: () => links}
const document = {
    querySelector: key => ({'.finder': finder, '.group-nav': nav})[key],
    querySelectorAll: () => [],
    getElementById: id => sections.get(id)
}
runInNewContext(read('assets/discovery.js'), {URL, document, window: {addEventListener() {}}})
assert.equal(finder.hidden, false)
const visible = () => cards.filter(c => !c.hidden)
let checked = 0

function checkQuery(query, storeId) {
    controls.input.value = query
    handlers.input()
    assert.deepEqual(visible().map(c => c.storeId), [String(storeId)], query)
    assert.equal(controls['[role=status]'].textContent, '1 result')
    checked++
}
for (const [id, queries] of Object.entries({
    6850424957: ['Bingo Caller – 75 & 90 Ball', 'بينجو'],
    6852874428: ['Tide Toss', 'الحلقات المائية'],
    6760822504: ['VaxPage: Baby Vaccine Tracker', 'Tateemi', 'تَطْعِيمِي'],
    6768992579: ['Arabic & ABC Coloring Book', 'ColorTalk', 'تعليم الحروف العربية: تلوين']
})) {
    for (const query of queries) checkQuery(query, id)
}
if (process.argv[2]) {
    const lookup = JSON.parse(read(process.argv[2]))
    assert.equal(lookup.resultCount, lookup.results.length)
    assert.deepEqual(lookup.results.map(r => String(r.trackId)).sort(), listed.map(c => c.storeId).sort())
    for (const {trackId, trackName, version} of lookup.results) {
        checkQuery(trackName, trackId)
        const card = visible()[0]
        const homeLink = home.split('\n').find(line =>
            line.includes('class="app-card"') && line.includes('id' + trackId))
        const versions = [card.html, homeLink || ''].flatMap(text =>
            [...text.matchAll(/class="(?:status [^"]+|app-tag)">([0-9.]+)</g)].map(m => m[1]))
        for (const shown of versions) assert.equal(shown, version, trackName)
    }
}
controls.input.value = 'unlisted-query-zz'
handlers.input()
assert.equal(visible().length, 0)
handlers.click()
assert.equal(visible().length, cards.length)
assert.equal(nav.hidden, false)
console.log(checked, 'title searches, no results and clear passed for', cards.length, 'cards.')
