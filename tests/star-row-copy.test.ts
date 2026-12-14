/**
 * The star footer row: what `mountStarRow` renders for each stored state.
 *
 * The row is the only surface that decides "prompt" versus "collapsed", and the
 * legacy-key sweep is what lets upgraded users see the v4 prompt again, so both
 * are asserted against a stand-in DOM instead of left to the browser smoke run.
 *
 * Run: `npm test`.
 */
import assert from 'node:assert/strict'
import { beforeEach, describe, it } from 'node:test'
import { readFileSync } from 'node:fs'
import { mountStarRow } from '../src/client/star-row-copy.ts'

// The generated STAR_VERSION is stamped from package.json by scripts/star-version.mjs,
// so the row is compared against the shipped version rather than a pinned literal.
const pkgVersion = (
  JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8')) as { version: string }
).version

interface FakeNode {
  tagName: string
  lang: string
  className: string
  id: string
  textContent: string
  href: string
  target: string
  rel: string
  type: string
  dataset: Record<string, string>
  attrs: Record<string, string>
  children: FakeNode[]
  parentNode: FakeNode | null
  listeners: Record<string, Array<() => void>>
  appendChild(child: FakeNode): FakeNode
  setAttribute(name: string, value: string): void
  getAttribute(name: string): string | null
  addEventListener(name: string, fn: () => void): void
  replaceChild(next: FakeNode, old: FakeNode): FakeNode
}

function node(tagName: string): FakeNode {
  const el: FakeNode = {
    tagName,
    lang: '',
    className: '',
    id: '',
    textContent: '',
    href: '',
    target: '',
    rel: '',
    type: '',
    dataset: {},
    attrs: {},
    children: [],
    parentNode: null,
    listeners: {},
    appendChild(child) {
      child.parentNode = el
      el.children.push(child)
      return child
    },
    setAttribute(name, value) {
      el.attrs[name] = value
    },
    getAttribute(name) {
      return el.attrs[name] ?? null
    },
    addEventListener(name, fn) {
      ;(el.listeners[name] ??= []).push(fn)
    },
    replaceChild(next, old) {
      const at = el.children.indexOf(old)
      assert.notEqual(at, -1, 'replaceChild: the node is not a child')
      next.parentNode = el
      el.children[at] = next
      return old
    },
  }
  return el
}

const head = node('head')

/** A Document stand-in carrying only what the row's pure DOM code touches. */
function fakeDocument(lang: string): Document {
  const root = node('html')
  root.lang = lang
  root.attrs.lang = lang
  const api = {
    head,
    documentElement: root,
    getElementById: (id: string): FakeNode | null => head.children.find((c) => c.id === id) ?? null,
    createElement: (tag: string): FakeNode => node(tag),
    createElementNS: (_ns: string, tag: string): FakeNode => node(tag),
  }
  return api as unknown as Document
}

/** Flattened text of a subtree, in document order. */
function text(node: FakeNode): string {
  return [node.textContent, ...node.children.map(text)].join(' ')
}

/** Depth-first search by predicate. */
function find(node: FakeNode, match: (c: FakeNode) => boolean): FakeNode | null {
  if (match(node)) return node
  for (const child of node.children) {
    const hit = find(child, match)
    if (hit) return hit
  }
  return null
}

const KV = new Map<string, string>()
const store = {
  getItem: (key: string) => KV.get(key) ?? null,
  setItem: (key: string, value: string) => void KV.set(key, value),
  removeItem: (key: string) => void KV.delete(key),
  clear: () => KV.clear(),
  key: (i: number) => [...KV.keys()][i] ?? null,
  get length() {
    return KV.size
  },
}

;(globalThis as unknown as { localStorage: Storage }).localStorage = store as unknown as Storage

beforeEach(() => {
  KV.clear()
  head.children.length = 0
})

describe('mountStarRow', () => {
  it('builds one neutral repository link with the GitHub mark once supported', () => {
    KV.set('dsh.star.sidebar-fold.v4.supported', '1')
    globalThis.document = fakeDocument('en')
    const row = mountStarRow(fakeDocument('en'))

    // Collapsed, the neutral anchor is the row itself; prompting, the prompt rows replace it.
    const anchor = find(row as unknown as FakeNode, (c) => c.tagName === 'a' && c.className === 'dsh-star-row')
    assert.ok(anchor, 'the neutral anchor must be present')
    assert.equal(anchor.href, 'https://github.com/drscrewdriver/dsh-sidebar-fold')
    assert.equal(anchor.target, '_blank')
    assert.equal(anchor.rel, 'noreferrer')
    assert.equal(anchor.dataset.starNs, 'sidebar-fold')
    assert.equal(text(anchor).includes('drscrewdriver/dsh-sidebar-fold'), true)

    const svg = anchor.children.find((c) => c.tagName === 'svg')
    assert.ok(svg, 'the GitHub mark must be rendered inline')
    assert.equal(svg.attrs.viewBox, '0 0 24 24')
    assert.equal(svg.getAttribute('aria-hidden'), 'true')
    const path = svg.children.find((c) => c.tagName === 'path')
    assert.ok(path)
    assert.match(path.attrs.d ?? '', /^M12 \.297c/)
  })

  it('injects its stylesheet once per document', () => {
    globalThis.document = fakeDocument('en')
    const doc = fakeDocument('en')
    mountStarRow(doc)
    mountStarRow(doc)
    const styles = head.children.filter((c) => c.tagName === 'style')
    assert.equal(styles.length, 2, 'row style + footer style, injected once each')
    assert.deepEqual(styles.map((s) => s.id).sort(), ['dsh-star-foot-style', 'dsh-star-row-style'])
  })

  it('prompts with version, star, support and issue actions when unsupported', () => {
    globalThis.document = fakeDocument('zh-CN')
    const row = mountStarRow(fakeDocument('zh-CN')) as unknown as FakeNode

    assert.equal(row.className, 'dsh-star-foot')
    assert.equal(row.children.length, 2, 'two footer lines')
    const body = text(row)
    assert.ok(body.includes('v' + pkgVersion), `the version stamp leads the row (expected v${pkgVersion})`)
    assert.ok(body.includes('觉得好用？'), 'the zh ask sentence is used')
    assert.ok(body.includes('去 GitHub 点个 Star'), 'star action copy')
    assert.ok(body.includes('我已支持'), 'support action copy')
    assert.ok(body.includes('反馈建议 / 提 issue'), 'issue action copy')

    const starLink = find(row, (c) => c.tagName === 'a' && c.textContent.includes('去 GitHub 点个 Star'))
    assert.ok(starLink, 'the star action links out')
    assert.equal(starLink.href, 'https://github.com/drscrewdriver/dsh-sidebar-fold')
    assert.equal(starLink.target, '_blank')

    const issueLink = find(row, (c) => c.tagName === 'a' && c.textContent.includes('反馈建议'))
    assert.ok(issueLink, 'the issue action links out')
    assert.equal(issueLink.href, 'https://github.com/drscrewdriver/dsh-sidebar-fold/issues/new')

    const support = find(row, (c) => c.tagName === 'button')
    assert.ok(support, 'the explicit support action is a real button')
    assert.equal(support.type, 'button')
    assert.equal(support.className, 'dsh-star-btn dsh-star-support')
  })

  it('follows the document language for its copy', () => {
    globalThis.document = fakeDocument('ja-JP')
    const row = mountStarRow(fakeDocument('ja-JP')) as unknown as FakeNode
    const body = text(row)
    assert.ok(body.includes('お役に立っていますか？'), 'ja ask sentence')
    assert.ok(body.includes('GitHub でスター'), 'ja star action')
    assert.equal(body.includes('觉得好用？'), false, 'zh copy must not leak into ja')
  })

  it('collapses to the neutral link plus issue after an explicit support', () => {
    KV.set('dsh.star.sidebar-fold.v4.supported', '1')
    globalThis.document = fakeDocument('en')
    const row = mountStarRow(fakeDocument('en')) as unknown as FakeNode

    assert.equal(row.className, 'dsh-star-foot-collapsed')
    const body = text(row)
    assert.equal(body.includes('Supported, thanks'), false, 'the prompt is gone once supported')
    const issue = find(row, (c) => c.tagName === 'a' && c.textContent.includes('Feedback / open an issue'))
    assert.ok(issue)
    assert.equal(issue.href, 'https://github.com/drscrewdriver/dsh-sidebar-fold/issues/new')
  })

  it('records support and collapses the row in place when the button is pressed', () => {
    globalThis.document = fakeDocument('en')
    const row = mountStarRow(fakeDocument('en')) as unknown as FakeNode
    const support = find(row, (c) => c.tagName === 'button')
    assert.ok(support)

    const parent = node('div')
    parent.appendChild(row)
    support.listeners.click?.[0]?.()

    assert.equal(KV.get('dsh.star.sidebar-fold.v4.supported'), '1')
    assert.equal(parent.children[0]?.className, 'dsh-star-foot-collapsed')
    assert.equal(text(parent).includes('Supported, thanks'), false)
  })

  it('sweeps the retired v1/v2/v3 star keys without inheriting their value', () => {
    KV.set('dsh.star.sidebar-fold.v3.supported', '1')
    KV.set('dsh.star.sidebar-fold.v2.dismissed', '1')
    KV.set('dsh.star.sidebar-fold.dismissed', '1')
    globalThis.document = fakeDocument('en')
    const row = mountStarRow(fakeDocument('en')) as unknown as FakeNode

    assert.equal(KV.has('dsh.star.sidebar-fold.v3.supported'), false)
    assert.equal(KV.has('dsh.star.sidebar-fold.v2.dismissed'), false)
    assert.equal(KV.has('dsh.star.sidebar-fold.dismissed'), false)
    assert.equal(row.className, 'dsh-star-foot', 'a stale v3 value must not suppress the v4 prompt')
  })
})
