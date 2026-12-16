/**
 * Pure-logic tests for the fold: header detection, group membership, the
 * nav-finding fallback chain, and alignment coercion.
 *
 * Run: `npm test` (node --test with type stripping; no DOM library involved —
 * the seams under test take plain objects).
 */
import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
  canMoveToMore,
  findPanelNav,
  foldTarget,
  isFixedLabel,
  isHidden,
  isKept,
  normalizeAlign,
  pruneHidden,
  recordsTouchRows,
  splitRows,
  stateOf,
  type RowLike,
} from '../src/client/fold.ts'
import { SHEET } from '../src/client/constants.ts'
import { TRAILING_SINCE, hostLine, isTrailingHost, readHostVersion } from '../src/client/host-line.ts'

/** A row stub carrying only what the fold reads. */
function row(label: string, options: { haspopup?: string; title?: string } = {}): RowLike {
  const attributes = new Map<string, string>()
  if (label !== '') attributes.set('aria-label', label)
  if (options.haspopup !== undefined) attributes.set('aria-haspopup', options.haspopup)
  return {
    getAttribute: (name: string) => attributes.get(name) ?? null,
    setAttribute: (name: string, value: string) => void attributes.set(name, value),
    removeAttribute: (name: string) => void attributes.delete(name),
    // Rows are never listened on by the pure seams; declared so the stub is a
    // truthful RowLike rather than a structurally-tolerated lie.
    addEventListener: () => {},
    textContent: options.title ?? '',
    isConnected: true,
  }
}

describe('isKept', () => {
  it('matches the keep list case- and whitespace-insensitively', () => {
    assert.equal(isKept(' 插件 ', ['插件', 'Plugins']), true)
    assert.equal(isKept('plugins', ['Plugins']), true)
    assert.equal(isKept('自动化任务', ['插件', 'Plugins']), false)
  })
  it('treats an unnamed row as kept (never fold what you cannot name)', () => {
    assert.equal(isKept('', []), true)
  })
})

describe('isHidden / stateOf', () => {
  it('never hides an unnamed row: the pin control is addressed by name', () => {
    assert.equal(isHidden('', ['插件']), false)
  })

  it('resolves the three states from the two lists', () => {
    assert.equal(stateOf('插件', ['插件'], []), 'always')
    assert.equal(stateOf('自动化任务', ['插件'], []), 'foldable')
    assert.equal(stateOf('插件市场', ['插件'], ['插件市场']), 'more')
  })

  it('lets the hide list win when a label sits in both', () => {
    assert.equal(stateOf('自动化任务', ['自动化任务'], ['自动化任务']), 'more')
  })
})

describe('fixed row / third-state capability', () => {
  it('recognises the host fixed panel in both shipped languages', () => {
    assert.equal(isFixedLabel('插件'), true)
    assert.equal(isFixedLabel(' plugins '), true)
    assert.equal(isFixedLabel('自动化任务'), false)
    assert.equal(isFixedLabel(''), false)
  })

  it('offers the third state only where the host can actually move the row', () => {
    assert.equal(canMoveToMore('自动化任务', true), true)
    assert.equal(canMoveToMore('自动化任务', false), false)
    assert.equal(canMoveToMore('插件', true), false)
  })

  it('drops the fixed row from a stale hide list', () => {
    assert.deepEqual(pruneHidden(['插件', '自动化任务', 'Plugins']), ['自动化任务'])
  })

  // The host never unpins its fixed row, so a config that lists it must read back
  // as “not hidden” instead of leaving the control pointing at a refused move.
  it('never reports the fixed row as hidden', () => {
    assert.equal(isHidden('插件', ['插件']), false)
    assert.equal(stateOf('插件', [], ['插件']), 'foldable')
  })
})

describe('recordsTouchRows', () => {
  const rowNode = { nodeType: 1, matches: (sel: string) => sel.includes('_panelRow'), querySelector: () => null }
  const wrapper = { nodeType: 1, matches: () => false, querySelector: () => ({}) }
  const textNode = { nodeType: 3 }

  it('ignores batches that cannot touch the sidebar', () => {
    assert.equal(recordsTouchRows([{ type: 'childList', addedNodes: [textNode] }]), false)
    assert.equal(recordsTouchRows([{ type: 'attributes' }]), false)
  })

  it('notices an added row and a wrapper that holds one', () => {
    assert.equal(recordsTouchRows([{ type: 'childList', addedNodes: [rowNode] }]), true)
    assert.equal(recordsTouchRows([{ type: 'childList', removedNodes: [wrapper] }]), true)
  })
})

describe('splitRows', () => {
  const plugins = row('插件')
  const schedules = row('自动化任务')
  const teams = row('agent团队')
  const more = row('更多', { haspopup: 'menu' })

  it('takes the haspopup row as the header, wherever it sits', () => {
    const split = splitRows([plugins, more, schedules, teams], ['插件'])
    assert.ok(split !== null)
    assert.equal(split.header, more)
    assert.deepEqual(split.group, [schedules, teams])
  })

  it('falls back to the last row when the host drops aria-haspopup', () => {
    const noPopup = [plugins, schedules, row('更多')]
    const split = splitRows(noPopup, ['插件'])
    assert.ok(split !== null)
    assert.equal(split.header, noPopup[2])
    assert.deepEqual(split.group, [schedules])
  })

  it('keeps listed labels visible and folds the rest', () => {
    const split = splitRows([plugins, schedules, teams, more], ['插件', 'agent团队'])
    assert.ok(split !== null)
    assert.deepEqual(split.group, [schedules])
  })

  it('refuses to mount a single-row nav', () => {
    assert.equal(splitRows([more], []), null)
    assert.equal(splitRows([], []), null)
  })

  it('returns an empty group when every sibling is kept', () => {
    const split = splitRows([plugins, more], ['插件'])
    assert.ok(split !== null)
    assert.deepEqual(split.group, [])
  })

  it('excludes rows that belong to the host "More" list', () => {
    const split = splitRows([plugins, schedules, teams, more], ['插件'], ['agent团队'])
    assert.ok(split !== null)
    assert.deepEqual(split.group, [schedules])
  })
})

describe('findPanelNav', () => {
  /** A nav stub whose only job is to answer the two queries the fallback makes. */
  function navStub(options: { ariaLabel?: string; fragment?: boolean; hasRow?: boolean }) {
    const rows = options.hasRow === true ? [row('插件')] : []
    return {
      querySelector: (selector: string) => {
        if (selector.startsWith('nav[aria-label=')) return null
        return rows[0] ?? null
      },
      querySelectorAll: () => rows,
      matches: (fragment: string) => options.fragment === true && fragment.includes('_panelList'),
      addEventListener: () => {},
    }
  }

  /** A document stub: `byLabel` is what `nav[aria-label="…"]` resolves to. */
  function docStub(byLabel: unknown, panelList: unknown = null, navs: unknown[] = []) {
    return {
      querySelector: (selector: string) => (selector.startsWith('nav[aria-label=') ? byLabel : null),
      querySelectorAll: (selector: string) => {
        if (selector.includes('_panelList')) return panelList === null ? [] : [panelList]
        if (selector === 'nav') return navs
        return []
      },
    }
  }

  it('prefers the semantic anchor (the nav’s own accessible name, zh then en)', () => {
    const zh = navStub({ ariaLabel: '全局面板', hasRow: true })
    assert.equal(findPanelNav(docStub(zh)), zh)
    const en = navStub({ ariaLabel: 'Global panels', hasRow: true })
    assert.equal(findPanelNav(docStub(en)), en)
  })

  it('falls back to the CSS-module fragment anchor', () => {
    const byFragment = navStub({ fragment: true, hasRow: true })
    assert.equal(findPanelNav(docStub(null, byFragment)), byFragment)
  })

  it('falls back to any nav that holds a panel row', () => {
    const loose = navStub({ hasRow: true })
    assert.equal(findPanelNav(docStub(null, null, [loose])), loose)
  })

  it('returns null instead of guessing at an unrelated nav', () => {
    assert.equal(findPanelNav(docStub(null, null, [])), null)
  })
})

describe('normalizeAlign', () => {
  it('passes through the three modes the stylesheet has rules for', () => {
    assert.equal(normalizeAlign('start'), 'start')
    assert.equal(normalizeAlign('center'), 'center')
    assert.equal(normalizeAlign('end'), 'end')
  })

  it('falls back to the shipped layout for anything else', () => {
    // The served value is an untyped string; an unknown mode must not leave the
    // nav carrying an attribute no rule matches.
    assert.equal(normalizeAlign('middle'), 'start')
    assert.equal(normalizeAlign(''), 'start')
    assert.equal(normalizeAlign(undefined), 'start')
    assert.equal(normalizeAlign(42), 'start')
  })
})

describe('foldTarget：折叠标记落在谁身上（issue #2）', () => {
  /**
   * A row stub that answers `closest('div[class*="_panelEntry"]')` the way the
   * host does from the 0.2.2 line on: the button's parent is the entry wrapper.
   * The wrapper is what `.panelList { display:flex; gap:2px }` counts as an item,
   * so hiding the button alone leaves an empty entry behind — that empty entry
   * was the reported ~10px gap (5 folded rows × 2px).
   */
  function wrappedRow(label: string) {
    const entry = row('')
    const button = row(label)
    // `closest` is typed as returning a real `Element`; the seam only ever calls
    // `getAttribute`/`setAttribute` on it, so a RowLike stub is the honest double.
    const stub = button as RowLike
    stub.closest = ((sel: string) => (sel.includes('_panelEntry') ? entry : null)) as unknown as (
      selector: string,
    ) => Element | null
    return { entry, button: stub }
  }

  it('marks the panelEntry wrapper when the host ships one', () => {
    const { entry, button } = wrappedRow('自动化任务')
    assert.equal(foldTarget(button), entry, '标记必须落在 div._panelEntry 上，而不是里面的 button')
  })

  it('falls back to the row itself on hosts without the wrapper', () => {
    const bare = row('自动化任务')
    assert.equal(foldTarget(bare), bare, '没有 panelEntry 的宿主上必须退回按钮本身')
  })

  it('survives a stub that has no closest at all', () => {
    // Older test doubles only implement the attribute faces; the seam must not throw.
    const bare = row('上下文洞察')
    assert.equal(foldTarget(bare), bare)
  })
})

describe('isTrailingHost：行尾内容槽的版本阈值', () => {
  it('记下首个带 trailing span 的宿主版本', () => {
    assert.equal(TRAILING_SINCE, '0.2.3-alpha.1')
  })

  it('把阈值之前的每一档都判成 legacy', () => {
    for (const version of ['0.2.1-rc.3', '0.2.2', '0.2.2-rc.5', '0.2.3-alpha.0']) {
      assert.equal(isTrailingHost(version), false, version)
    }
  })

  it('把阈值当档及之后都判成 trailing', () => {
    const versions = [
      '0.2.3-alpha.1',
      '0.2.3-alpha.2',
      '0.2.3-beta.1',
      '0.2.3-rc.1',
      '0.2.3',
      '0.3.0-alpha.1',
      '0.3.0-rc.2',
    ]
    for (const version of versions) assert.equal(isTrailingHost(version), true, version)
  })

  it('接受 v 前缀并忽略 build 元数据', () => {
    assert.equal(isTrailingHost('v0.3.0-rc.2'), true)
    assert.equal(isTrailingHost('0.3.0-rc.2+build.7'), true)
    assert.equal(isTrailingHost('0.2.3-alpha.1+sha.abc'), true)
    assert.equal(isTrailingHost('v0.2.2-rc.5'), false)
  })

  it('按 semver 排序预发布号，而不是按字符串', () => {
    assert.equal(isTrailingHost('0.2.3-alpha.9'), true)
    assert.equal(isTrailingHost('0.2.3-alpha'), false, '较短的预发布号更旧：alpha < alpha.1')
    assert.equal(isTrailingHost('0.2.3-beta.0'), true)
  })

  it('缺版本或不可解析时绝不猜', () => {
    for (const version of ['', '   ', null, undefined, 'garbage', '0.2', '0.2.3.4', 'v', 'release-0.2.3']) {
      assert.equal(isTrailingHost(version), false, String(version))
    }
  })
})

describe('readHostVersion：读宿主 boot graph 的发布标签', () => {
  /** Run `body` with `globalThis.window` replaced, then put the real global back. */
  function withWindow(value: unknown, body: () => void): void {
    const scope = globalThis as unknown as Record<string, unknown>
    const had = 'window' in scope
    const previous = scope.window
    scope.window = value
    try {
      body()
    } finally {
      if (had) scope.window = previous
      else delete scope.window
    }
  }

  it('读到 __DSH_BOOT__.release.version', () => {
    withWindow({ __DSH_BOOT__: { release: { version: '0.3.0-rc.2' } } }, () => {
      assert.equal(readHostVersion(), '0.3.0-rc.2')
    })
  })

  it('release 缺失、版本非字符串或空串时返回 null', () => {
    withWindow({ __DSH_BOOT__: {} }, () => assert.equal(readHostVersion(), null))
    withWindow({ __DSH_BOOT__: { release: {} } }, () => assert.equal(readHostVersion(), null))
    withWindow({ __DSH_BOOT__: { release: { version: 42 } } }, () => assert.equal(readHostVersion(), null))
    withWindow({ __DSH_BOOT__: { release: { version: '  ' } } }, () => assert.equal(readHostVersion(), null))
  })

  it('没有 window / 没有 boot graph 时返回 null 且不抛', () => {
    withWindow(undefined, () => assert.equal(readHostVersion(), null))
    withWindow({}, () => assert.equal(readHostVersion(), null))
  })

  it('stub 之后把 globalThis.window 还原', () => {
    withWindow({ __DSH_BOOT__: { release: { version: '0.3.0-rc.2' } } }, () => {})
    assert.equal('window' in (globalThis as unknown as Record<string, unknown>), false)
  })
})

describe('hostLine：结构优先，版本兜底', () => {
  /** A nav stub answering the one query `hostLine` makes. */
  const nav = (hasTrailing: boolean) => ({
    querySelector: (selector: string) => (hasTrailing && selector.includes('_panelTrailing') ? {} : null),
  })

  it('DOM 有 trailing span 即判 trailing，哪怕版本很旧（回补移植）', () => {
    const scope = globalThis as unknown as Record<string, unknown>
    const had = 'window' in scope
    const previous = scope.window
    scope.window = { __DSH_BOOT__: { release: { version: '0.2.2-rc.5' } } }
    try {
      assert.equal(hostLine(nav(true)), 'trailing')
    } finally {
      if (had) scope.window = previous
      else delete scope.window
    }
  })

  it('DOM 无 span 但版本在阈值之后时判 trailing（版本兜前）', () => {
    const scope = globalThis as unknown as Record<string, unknown>
    const had = 'window' in scope
    const previous = scope.window
    scope.window = { __DSH_BOOT__: { release: { version: '0.3.0-rc.2' } } }
    try {
      assert.equal(hostLine(nav(false)), 'trailing')
    } finally {
      if (had) scope.window = previous
      else delete scope.window
    }
  })

  it('DOM 无 span 且版本在阈值之前时判 legacy', () => {
    const scope = globalThis as unknown as Record<string, unknown>
    const had = 'window' in scope
    const previous = scope.window
    scope.window = { __DSH_BOOT__: { release: { version: '0.2.2-rc.5' } } }
    try {
      assert.equal(hostLine(nav(false)), 'legacy')
    } finally {
      if (had) scope.window = previous
      else delete scope.window
    }
  })

  it('无 nav（node 环境）时只看版本，不抛', () => {
    assert.equal(hostLine(), 'legacy')
    assert.equal(hostLine(null), 'legacy')
    assert.equal(hostLine(undefined), 'legacy')
  })

  it('querySelector 抛错时退回版本判定，不把异常抛给调用方', () => {
    const throwing = { querySelector: () => { throw new Error('detached') } }
    assert.equal(hostLine(throwing), 'legacy')
  })
})

describe('SHEET：行尾内容槽的补偿规则（0.2.3+）', () => {
  /**
   * The whole `selector{decls}` block for one selector. The selector must end in
   * `{`: the end-alignment padding rule is a prefix of the end trailing rule, and a
   * plain `indexOf` would hand back the longer one.
   */
  function ruleFor(selector: string): string {
    const start = SHEET.indexOf(`${selector}{`)
    assert.ok(start >= 0, `缺少规则：${selector}`)
    const close = SHEET.indexOf('}', start)
    return SHEET.slice(start, close + 1)
  }

  it('中心档把 trailing 的 auto margin 与 31px 保留位一起清掉', () => {
    const block = ruleFor('[data-dshsf-host="trailing"][data-dshsf-align="center"] div[class*="_panelEntryWide"] button[class*="_panelRow"] [class*="_panelTrailing"]')
    assert.match(block, /margin-left:0/)
    assert.match(block, /min-width:0/)
  })

  it('右对齐档同样清零，否则内容离行尾多 31px', () => {
    const block = ruleFor('[data-dshsf-host="trailing"][data-dshsf-align="end"] div[class*="_panelEntryWide"] button[class*="_panelRow"] [class*="_panelTrailing"]')
    assert.match(block, /margin-left:0/)
    assert.match(block, /min-width:0/)
  })

  it('右对齐档把宽栏行的右内边距钉回宿主的 38px', () => {
    const block = ruleFor('[data-dshsf-host="trailing"][data-dshsf-align="end"] div[class*="_panelEntryWide"] button[class*="_panelRow"]')
    assert.match(block, /padding-right:38px/)
    assert.match(block, /_panelEntryWide/)
  })

  it('不用 :empty 判空（alpha.3 起 outlet 锚使该选择器永不命中）', () => {
    assert.equal(SHEET.includes(':empty'), false)
    assert.equal(SHEET.includes('_panelTrailing:empty'), false)
  })
})
