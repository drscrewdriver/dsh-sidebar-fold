/**
 * The "More" menu's settings row: navigation routes and the row contract.
 *
 * `menu-entry.ts` reaches React through the host's module table (`require`), so
 * this suite installs a stand-in for both the loader and the DOM — the row is
 * still exercised as running code, not as text.
 *
 * Run: `npm test`.
 */
import assert from 'node:assert/strict'
import { beforeEach, describe, it } from 'node:test'
import { CLS, PKG_NAME } from '../src/client/constants.ts'

interface FakeElement {
  type: string
  props: Record<string, unknown> & { onClick?: () => void }
  children: unknown[]
}

const createElement = (type: string, props?: Record<string, unknown>, ...children: unknown[]): FakeElement => ({
  type,
  props: (props ?? {}) as FakeElement['props'],
  children,
})

const react = { createElement }
const loader = (id: string): unknown => {
  if (id === 'react') return react
  throw new Error(`unexpected host module: ${id}`)
}

// The module reads the host loader's `require` and the shell's language tag at load time.
;(globalThis as unknown as { require: (id: string) => unknown }).require = loader
globalThis.document = { documentElement: { lang: 'zh-CN' } } as unknown as Document

const { adoptPluginNavigation, createSettingsRow, openPluginSettings } = await import('../src/client/menu-entry.ts')

type Row = (props: { onDismiss?: () => void }) => FakeElement

function recorder(): { calls: string[]; ctx: { get: (name: string) => unknown } } {
  const calls: string[] = []
  return { calls, ctx: { get: (name: string) => (name === 'layout' ? { selectPanel: (id: string) => calls.push('panel:' + id) } : undefined) } }
}

beforeEach(() => {
  adoptPluginNavigation(undefined)
})

describe('createSettingsRow', () => {
  it('renders a menuitem button labelled by the shell language', () => {
    const Row = createSettingsRow({}) as Row
    const wrapper = Row({})

    assert.equal(wrapper.type, 'div')
    assert.equal(wrapper.props.className, CLS.menuGroup)
    const button = wrapper.children[0] as FakeElement
    assert.equal(button.type, 'button')
    assert.equal(button.props.role, 'menuitem')
    assert.equal(button.props.className, CLS.menuRow)
    assert.equal(button.props.title, '侧栏折叠设置')
    assert.equal(button.props['aria-label'], '侧栏折叠设置')

    const glyph = button.children[0] as FakeElement
    assert.equal(glyph.type, 'svg')
    assert.equal(glyph.props.className, CLS.menuIcon)
    assert.equal(glyph.children.length, 3, 'two paths/circles pair to the slider stops')
    const label = button.children[1] as FakeElement
    assert.equal(label.props.className, CLS.menuText)
    assert.equal(label.children[0], '侧栏折叠设置')
  })

  it('dismisses the menu before navigating on click', () => {
    const order: string[] = []
    const ctx = { get: (name: string) => (name === 'layout' ? { selectPanel: () => order.push('navigate') } : undefined) }
    const Row = createSettingsRow(ctx) as Row
    const button = (Row({ onDismiss: () => order.push('dismiss') }).children[0] as FakeElement)
    button.props.onClick?.()
    assert.deepEqual(order, ['dismiss', 'navigate'])
  })

  it('still navigates when the dismiss callback throws', () => {
    const order: string[] = []
    const ctx = { get: (name: string) => (name === 'layout' ? { selectPanel: () => order.push('navigate') } : undefined) }
    const Row = createSettingsRow(ctx) as Row
    const button = (Row({
      onDismiss: () => {
        throw new Error('menu already torn down')
      },
    }).children[0] as FakeElement)
    assert.doesNotThrow(() => button.props.onClick?.())
    assert.deepEqual(order, ['navigate'])
  })
})

describe('openPluginSettings', () => {
  it('falls back to the plugin panel when no navigation face is served', () => {
    const { calls, ctx } = recorder()
    openPluginSettings(ctx)
    assert.deepEqual(calls, ['panel:plugins'])
  })

  it('survives a ctx.get that throws', () => {
    const calls: string[] = []
    const ctx = {
      get: () => {
        throw new Error('service unavailable')
      },
    }
    openPluginSettings(ctx)
    assert.deepEqual(calls, [])
  })

  it('ignores faces that carry neither route', () => {
    const { calls, ctx } = recorder()
    adoptPluginNavigation(null)
    adoptPluginNavigation(42)
    adoptPluginNavigation({})
    adoptPluginNavigation({ openBundle: 'not-a-function' })
    openPluginSettings(ctx)
    assert.deepEqual(calls, ['panel:plugins'])
  })

  it('opens this bundle page once a navigation face is adopted', () => {
    const calls: string[] = []
    adoptPluginNavigation({ openBundle: (name: string) => calls.push('bundle:' + name) })
    openPluginSettings(recorder().ctx)
    assert.deepEqual(calls, ['bundle:' + PKG_NAME])
  })

  it('opens the plugin list when only that route exists', () => {
    const calls: string[] = []
    adoptPluginNavigation({ openList: () => calls.push('list') })
    openPluginSettings(recorder().ctx)
    assert.deepEqual(calls, ['list'])
  })

})
