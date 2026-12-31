// The catalog and indexes are discovery surfaces. Their listings are not editorial recommendations.
export const directories = new Set(['/', '/apps/', '/blog/'])

const guides = new Set([
  '5-1-1-contraction-rule-when-to-call-midwife', 'ad-free-kids-games-iphone', 'best-cooking-games-iphone-offline-arabic',
  'best-offline-adfree-iphone-games', 'egyptian-iphone-games',
  'offline-iphone-games-for-travel', 'small-offline-iphone-games',
  'clean-up-codex-claude-worktrees', 'git-cannot-delete-branch-used-by-worktree',
  'git-worktree-remove-keep-branch', 'keep-mac-awake-ai-agents-overnight',
  'xcode-deriveddata-safe-to-delete',
  'gulf-vaccination-schedules-2026', 'saudi-vaccination-schedule-2026',
  'quran-apps-apple-tv-compared', 'quran-radio-app-iphone-hona-elqahra',
  'score-keeper-app-iphone-apple-tv', 'why-pomodoro-technique-works',
  'compartir-wifi-qr-iphone', 'iphone-personal-hotspot-qr-code',
  'iphone-wifi-qr-code-not-showing', 'print-wifi-qr-code-sign-iphone',
  'share-wifi-password-iphone-to-android', 'share-wifi-qr-code-iphone',
  'wlan-passwort-teilen-qr-code-iphone',
])

export function tierOf(route) {
  if (/\/(privacy|support)\//.test(route) || [
    '/drive-town/credits.html', '/wifi-qr/generator/hotspot.html', '/autobees-complete/daily/',
  ].includes(route)) return null
  if (directories.has(route)) return 2
  if (route.startsWith('/blog/')) return guides.has(route.split('/')[2]) ? 2 : 3
  // Product destinations include interactive experiences and localized landing pages.
  return /^\/[^/]+\/(?:[a-z]{2}\/)?$/.test(route) ? 1 : 2
}

// Tool access is part of the product UI. Keep these paths visible separately in the report.
export function isToolLink(from, to, classes) {
  return (/^\/wifi-qr\/(ar\/)?$/.test(from) && to === '/wifi-qr/generator/' && classes.includes('button')) ||
    (/^\/hona-elqahra\/(ar\/)?$/.test(from) && to === from + 'stations/' &&
      classes.some(c => ['btn-secondary', 'store-btn'].includes(c))) ||
    (from === '/drive-town/' && to === '/drive-town/guide/')
}

// Outstanding body links on files owned by #182 and #189 at a2d1b15.
// Cap each source/target pair independently, including repeated calls to the same article.
// Delete allowances alongside the corresponding cleanup after the competing PRs land.
export function deferredLimit(from, target) {
  const post = target.replace(/^\/blog\//, '').replace(/\/$/, '')
  if (from === '/nightcap-awake/') {
    return Number(['/nightcap-awake/vs-amphetamine/', '/blog/keep-mac-awake-ai-agents-overnight/'].includes(target))
  }
  if (!target.startsWith('/blog/')) return 0
  if (from === '/tateemi/' || from === '/tateemi/en/') return Number(post === 'saudi-vaccination-schedule-2026')
  if (from === '/tally/') {
    return new Map([
      ['score-keeper-app-iphone-apple-tv', 1], ['tally-1-3-2-release-notes', 2], ['tally-1-7-0-release-notes', 3],
    ]).get(post) ?? 0
  }
  if (from === '/colortalk/') {
    return Number(/^colortalk-(abc-coloring-launch|1-(1|2|2-1|3-1)-release-notes)$/.test(post))
  }
  if (/^\/sajda\/(?:(ar|bn|es|fr|id|ru|sv|tr|ur|zh)\/)?$/.test(from)) {
    const comparison = 'quran-apps-apple-tv-compared' + (from === '/sajda/ar/' ? '/ar' : '')
    if (post === comparison) return from === '/sajda/' || from === '/sajda/ar/' ? 2 : 1
    if (['sajdah-2-1-release-notes', 'sajdah-prayer-screen-apple-tv'].includes(post)) return 2
    return Number([
      'building-sajdah-apple-tv-journey', 'sajdah-ayah-word-tracking',
      'sajdah-1-6-0-release-notes', 'sajdah-1-7-4-release-notes',
    ].includes(post))
  }
  return 0
}

// Assign by reader task, including translated slugs. Reassess new families in the fortnightly audit.
const topics = [
  ['wifi', /wifi|wlan|hotspot/],
  ['games', /nona|baba-abdo|koshary|iphone-games|games-iphone|colortalk|autobees|tide-toss|bingo-caller/],
  ['developer', /worktree|xcode|mac-awake|swiftui|nightcap|disksage/],
  ['kettlebell', /swing|kettlebell/],
  ['quran', /sajda|quran|hona-elqahra/],
  ['vaccination', /tateemi|vaccination/],
  ['contractions', /calmwave|contraction/],
  ['focus', /hourglass|pomodoro/],
  ['score', /tally|score-keeper/],
  ['driving', /drive-town|autotheorie/],
  ['surfing', /surfing/],
  ['tuning', /lugtune/],
  ['finance', /kashfna/],
]

export function clusterOf(route) {
  if (directories.has(route)) return 'index'
  if (!tierOf(route)) return null
  return topics.find(([, pattern]) => pattern.test(route))?.[0] ?? null
}
