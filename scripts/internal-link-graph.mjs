#!/usr/bin/env node
// Adapted from Illyism/seo-skills (internal-linking) for static HTML sites.
// Usage: SITE=https://yoloabdo.com node scripts/internal-link-graph.mjs > seo/internal-link-graph.json
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join, relative, sep } from 'node:path'
import { clusterOf, deferredLimit, directories, isToolLink, tierOf } from './link-tiers.mjs'

const ROOT = process.cwd()
const SITE = (process.env.SITE ?? 'https://yoloabdo.com').replace(/\/+$/, '')
const SKIP_DIRS = new Set(['.git', '.claude', 'node_modules', 'seo', 'scripts', 'vendor', 'assets', 'images', 'media'])

// Keep the existing upper-40% funnel targets alongside the stricter primary destination check.
const conversionHubs = new Set([
  '/apps/', '/wifi-qr/generator/', '/wifi-qr/airbnb-wifi-sign/', '/wifi-qr/vs-canva-etsy/',
  '/hona-elqahra/stations/', '/hona-elqahra/ar/stations/', '/swingcoach/vs-kettlebell-apps/',
  '/nightcap-awake/vs-amphetamine/', '/drive-town/guide/',
])

function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    if (name.startsWith('.') || SKIP_DIRS.has(name)) continue
    const full = join(dir, name)
    const st = statSync(full)
    if (st.isDirectory()) walk(full, out)
    else if (name.endsWith('.html')) out.push(full)
  }
  return out
}

function routeOf(file) {
  const rel = relative(ROOT, file).split(sep).join('/')
  if (rel === 'index.html') return '/'
  if (rel === '404.html') return null
  if (rel.endsWith('/index.html')) return '/' + rel.slice(0, -'index.html'.length)
  return '/' + rel
}

function normalizeHref(href, currentRoute) {
  if (!href.trim() || href.trim().startsWith('#')) return null
  try {
    const url = new URL(href, SITE + currentRoute)
    if (url.origin !== new URL(SITE).origin) return null
    return url.pathname.replace(/\/index\.html$/, '/')
  } catch {
    return null
  }
}

function stripChrome(html) {
  return html
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '')
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, '')
    .replace(/<nav\b[^>]*>[\s\S]*?<\/nav>/gi, '')
    .replace(/<footer\b[^>]*>[\s\S]*?<\/footer>/gi, '')
}

function extractLinks(html, currentRoute) {
  const links = []
  const re = /<a\b([^>]*?\shref\s*=\s*["']([^"']+)["'][^>]*)>([\s\S]*?)<\/a>/gi
  let m
  while ((m = re.exec(html)) !== null) {
    const target = normalizeHref(m[2], currentRoute)
    if (!target) continue
    const classes = (m[1].match(/\sclass=["']([^"']+)["']/i)?.[1] ?? '').split(/\s+/)
    const anchor = m[3].replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()
    links.push({ target, anchor, classes, offset: m.index })
  }
  return links
}

const files = walk(ROOT).sort()
const routeToFile = new Map()
for (const file of files) {
  const route = routeOf(file)
  if (route) routeToFile.set(route, relative(ROOT, file).split(sep).join('/'))
}

const outbound = new Map()
const downwardLinks = []
const inbound = new Map()
const anchorsByTarget = new Map()
const blogUpper40 = []

for (const file of files) {
  const route = routeOf(file)
  if (!route) continue
  const raw = readFileSync(file, 'utf8')
  const bodyOnly = stripChrome(raw)
  const links = extractLinks(bodyOnly, route)

  const counts = new Map()
  for (const { target, anchor, classes } of links) {
    let resolved = target
    if (!routeToFile.has(resolved) && routeToFile.has(resolved + '/')) resolved += '/'
    if (resolved === route || !routeToFile.has(resolved)) continue
    const tier = tierOf(route)
    const targetTier = tierOf(resolved)
    const kind = directories.has(route) || directories.has(resolved) ? 'listing' : isToolLink(route, resolved, classes) ? 'tool' : 'body'
    if (!outbound.has(route)) outbound.set(route, [])
    outbound.get(route).push({ target: resolved, anchor, kind })
    if (tier && targetTier > tier && kind === 'body') {
      const count = (counts.get(resolved) ?? 0) + 1
      counts.set(resolved, count)
      const deferred = count <= deferredLimit(route, resolved)
      downwardLinks.push({ from: route, target: resolved, tier, targetTier, anchor, deferred })
    }
    if (!inbound.has(resolved)) inbound.set(resolved, new Set())
    inbound.get(resolved).add(route)
    if (!anchorsByTarget.has(resolved)) anchorsByTarget.set(resolved, new Set())
    if (anchor) anchorsByTarget.get(resolved).add(anchor.toLowerCase())
  }

  if (route.startsWith('/blog/') && route !== '/blog/') {
    const artMatch = raw.match(/<article\b[^>]*>([\s\S]*?)<\/article>/i)
    const artBody = stripChrome(artMatch ? artMatch[1] : raw)
    const artLinks = extractLinks(artBody, route)
    let firstMoney = null
    let primary = null
    for (const l of artLinks) {
      let resolved = l.target
      if (!routeToFile.has(resolved) && routeToFile.has(resolved + '/')) resolved += '/'
      if (!routeToFile.has(resolved)) continue
      if (tierOf(resolved) === 1 || conversionHubs.has(resolved)) {
        const hit = { target: resolved, pct: 100 * l.offset / artBody.length }
        firstMoney ??= hit
        if (tierOf(resolved) === 1) {
          primary = hit
          break
        }
      }
    }
    blogUpper40.push({
      route,
      firstMoneyTarget: firstMoney?.target ?? null,
      firstMoneyPct: firstMoney ? Math.round(firstMoney.pct) : null,
      primaryTarget: primary?.target ?? null,
      primaryPct: primary ? Math.round(primary.pct) : null,
      passPrimaryUpper40: primary !== null && primary.pct <= 40,
      passUpper40: firstMoney !== null && firstMoney.pct <= 40,
    })
  }
}

const rows = [...routeToFile.entries()].map(([route, file]) => {
  const from = [...(inbound.get(route) ?? [])].sort()
  const blogFrom = from.filter((r) => r.startsWith('/blog/') && r !== '/blog/')
  return {
    route,
    file,
    tier: tierOf(route),
    cluster: clusterOf(route),
    money: tierOf(route) === 1,
    outbound: outbound.get(route) ?? [],
    contextualInbound: from.length,
    blogInbound: blogFrom.length,
    distinctAnchors: anchorsByTarget.get(route)?.size ?? 0,
    linkedFrom: from,
  }
}).sort((a, b) => a.contextualInbound - b.contextualInbound || a.route.localeCompare(b.route))

const orphanMoneyPages = rows.filter((r) => r.money && r.contextualInbound < 3).map((r) => r.route)
const lateOrMissingBlogLinks = blogUpper40.filter((b) => !b.passUpper40)

console.log(JSON.stringify({
  generatedAt: new Date().toISOString(),
  totalPages: rows.length,
  moneyPagesCount: rows.filter(r => r.money).length,
  tierCounts: [1, 2, 3].map(t => rows.filter(r => r.tier === t).length),
  orphanPages: rows.filter(r => !r.contextualInbound).map(r => r.route),
  downwardLinks,
  blogUpper40,
  unclassified: rows.filter(r => r.tier && !r.cluster).map(r => r.route),
  missingHubLinks: rows.filter(r => r.tier === 3 && !r.outbound.some(
    l => tierOf(l.target) === 2 && clusterOf(l.target) === r.cluster
  )).map(r => r.route),
  missingProductLinks: rows.filter(r => r.tier === 2 && !r.outbound.some(
    l => tierOf(l.target) === 1 && (directories.has(r.route) || clusterOf(l.target) === r.cluster)
  )).map(r => r.route),
  // Portfolio sibling selectors on product pages are separate from guide/article recommendations.
  unrelatedLateralLinks: rows.filter(r => r.tier >= 2).flatMap(r => r.outbound
    .filter(l => l.kind === 'body' && tierOf(l.target) === r.tier && clusterOf(l.target) !== r.cluster)
    .map(l => ({ from: r.route, target: l.target }))),
  orphanMoneyPages,
  lateOrMissingBlogLinksCount: lateOrMissingBlogLinks.length,
  lateOrMissingBlogLinks,
  moneyPages: rows.filter((r) => r.money).map(({ outbound, ...row }) => row),
  pages: rows,
}, null, 2))
