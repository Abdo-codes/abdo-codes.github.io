// Run with node scripts/check-tracking.mjs. No requests to GA or Apple.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'

const source = readFileSync('assets/track.js', 'utf8')
const location = new URL('https://yoloabdo.com/blog/share-wifi-qr-code-iphone/')
const handlers = {}
const events = []
const document = {
  documentElement: { lang: 'en' },
  readyState: 'loading',
  addEventListener(type, handler) { handlers[type] = handler },
  querySelectorAll(selector) {
    return selector.startsWith('link') ? [
      { hreflang: 'ar', href: location.href + 'ar/' }
    ] : []
  }
}
runInNewContext(source, {
  document, location, URL,
  gtag: (command, name, params) => events.push({ command, name, ...params })
})

function click(href, button = 0) {
  const link = Object.assign(new URL(href, location), {
    hasAttribute: () => false,
    closest: selector => selector === '[data-cta]' ? { getAttribute: () => 'inline' } : null
  })
  const target = { nodeType: 1, closest: () => link }
  const type = button ? 'auxclick' : 'click'
  handlers[type]({ type, target, button })
  return link.href
}

for (const href of ['#print', '/apps/', '/wifi-qr/support/', '/wifi-qr/generator/',
  '/blog/next/', 'https://example.org/wifi-qr/?next=apps.apple.com']) click(href)
click('/wifi-qr/', 2)
assert.equal(events.length, 0)
click('/wifi-qr/?token=private#section')
click('/baba-abdo/en/', 1)
click('ar/')
const store = click('https://apps.apple.com/app/id6776169783')
click('https://testflight.apple.com/join/Yk2ZgDkn')
location.pathname = '/apps/'
click('/wifi-qr/')
assert.deepEqual(events.map(e => e.name), [
  'guide_app_click', 'guide_app_click', 'language_switch', 'app_store_click', 'testflight_click'
])
assert.equal(events[0].link_url, 'https://yoloabdo.com/wifi-qr/')
assert.equal(events[0].app_name, events[3].app_name)
assert.equal(events[1].app_name, 'Baba Abdo')
assert.equal(events[2].target_language, 'ar')
assert.equal(events[4].app_name, 'SwingCoach')
assert.ok(events.every(e => e.command === 'event' && e.placement === 'inline' && e.transport_type === 'beacon'))
assert.equal(new URL(store).searchParams.get('ct'), 'web-share-wifi-qr-code-iphone')
events.length = 0
location.pathname = '/'
for (const href of ['#apps', '/blog/', '/wifi-qr/', '/apps/subpage/', 'https://example.org/apps/']) click(href)
click('/apps/', 2)
assert.equal(events.length, 0)
click('/apps/?token=private#games')
location.pathname = '/index.html'
click('/apps/', 1)
assert.deepEqual(events.map(e => e.name), ['home_catalog_click', 'home_catalog_click'])
assert.ok(events.every(e => e.placement === 'inline' && e.link_url === 'https://yoloabdo.com/apps/' &&
  e.transport_type === 'beacon'))
events.length = 0
location.pathname = '/blog/share-wifi-qr-code-iphone/'
click('/calmwave/')
const calmGuideStore = click('https://apps.apple.com/app/id6848814672')
location.pathname = '/calmwave/'
const calmHomeStore = click('https://apps.apple.com/app/id6848814672')
assert.deepEqual(events.map(e => e.name), ['guide_app_click', 'app_store_click', 'app_store_click'])
assert.equal(events[0].app_name, 'CalmWave')
assert.equal(events[0].link_url, 'https://yoloabdo.com/calmwave/')
assert.equal(events[1].app_name, 'CalmWave')
assert.equal(events[1].app_id, '6848814672')
const calmGuideUrl = new URL(calmGuideStore)
assert.equal(calmGuideUrl.searchParams.get('pt'), '118222814')
assert.equal(calmGuideUrl.searchParams.get('ct'), 'web-share-wifi-qr-code-iphone')
assert.equal(calmGuideUrl.searchParams.get('mt'), '8')
const calmHomeUrl = new URL(calmHomeStore)
assert.equal(calmHomeUrl.searchParams.get('pt'), '118222814')
assert.equal(calmHomeUrl.searchParams.get('ct'), 'web-calmwave')
assert.equal(calmHomeUrl.searchParams.get('mt'), '8')
console.log('Catalog, guide, language, store and beta tracking passed.')
