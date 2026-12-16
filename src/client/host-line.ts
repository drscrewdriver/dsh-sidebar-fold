/**
 * Which panel-row line the running host is on.
 *
 * From `0.2.3-alpha.1` on, every panel row carries an unconditional
 * `span._panelTrailing` after its title. That span owns the row's free space
 * (`margin-left:auto`, plus `min-width:31px` on wide rows), so the
 * `justify-content` this plugin writes only reaches rows without it — today the
 * "More" row. Every other row needs the compensation rules in `constants.ts`,
 * and those rules must not exist on an older host, where the span never appears.
 *
 * The DOM shape is the truth and the boot label is the corroboration: a host that
 * back-ports the span must be treated as trailing even when its label is old, and
 * a host that drops the span later needs no rule to hit. A label that is missing
 * or unparseable never guesses — it reads as `legacy`, i.e. exactly the behaviour
 * this plugin shipped before the compensation existed.
 *
 * Deliberately DOM-free: every seam takes a plain object (the real nav element
 * satisfies it), so node tests need no DOM library, and nothing here imports a
 * host package.
 */
import { SEL } from './constants.ts'

/** First host line whose panel row carries the `_panelTrailing` span. */
export const TRAILING_SINCE = '0.2.3-alpha.1'

/** The host's panel-row structure line. */
export type HostLine = 'trailing' | 'legacy'

/** One parsed release label: the numeric core and its dot-separated prerelease. */
interface Release {
  core: [number, number, number]
  pre: string[]
}

/**
 * Parse `v?<major>.<minor>.<patch>[-<pre>][+<build>]`.
 *
 * Build metadata carries no ordering and is dropped; a `v` prefix is accepted
 * because release tags ship in both spellings.
 * @param value - the label to parse.
 * @returns the parsed release, or `null` when the label is not semver-shaped.
 */
function parseRelease(value: string | null | undefined): Release | null {
  if (typeof value !== 'string') return null
  const match = /^v?(\d+)\.(\d+)\.(\d+)(?:-([0-9A-Za-z.-]+))?(?:\+[0-9A-Za-z.-]+)?$/.exec(value.trim())
  if (match === null) return null
  return {
    core: [Number(match[1]), Number(match[2]), Number(match[3])],
    pre: match[4] === undefined ? [] : match[4].split('.'),
  }
}

/**
 * Semver identifier order: numeric identifiers compare numerically and rank
 * below every alphanumeric one.
 * @param a - the left identifier.
 * @param b - the right identifier.
 * @returns -1 / 0 / 1.
 */
function compareIdentifier(a: string, b: string): number {
  const aNumeric = /^\d+$/.test(a)
  const bNumeric = /^\d+$/.test(b)
  if (aNumeric && bNumeric) return Math.sign(Number(a) - Number(b))
  if (aNumeric) return -1
  if (bNumeric) return 1
  return a < b ? -1 : a > b ? 1 : 0
}

/**
 * Order two parsed releases the way semver does.
 * @param a - the left release.
 * @param b - the right release.
 * @returns -1 when `a` is older, 0 when equal, 1 when newer.
 */
function compareRelease(a: Release, b: Release): number {
  for (let index = 0; index < 3; index += 1) {
    const delta = a.core[index] - b.core[index]
    if (delta !== 0) return delta < 0 ? -1 : 1
  }
  // A release outranks every prerelease of the same core.
  if (a.pre.length === 0 || b.pre.length === 0) {
    return a.pre.length === b.pre.length ? 0 : a.pre.length === 0 ? 1 : -1
  }
  const length = Math.max(a.pre.length, b.pre.length)
  for (let index = 0; index < length; index += 1) {
    const left = a.pre[index]
    const right = b.pre[index]
    // A shorter prerelease list wins: `0.2.3-alpha` < `0.2.3-alpha.1`.
    if (left === undefined) return -1
    if (right === undefined) return 1
    const delta = compareIdentifier(left, right)
    if (delta !== 0) return delta
  }
  return 0
}

/**
 * Compare a DSH release label against the trailing line.
 * @param version - the release label, or `null`/`undefined` when the host publishes none.
 * @returns true from `0.2.3-alpha.1` on; false for older or unparseable labels.
 */
export function isTrailingHost(version: string | null | undefined): boolean {
  const parsed = parseRelease(version)
  const since = parseRelease(TRAILING_SINCE)
  if (parsed === null || since === null) return false
  return compareRelease(parsed, since) >= 0
}

/** The boot-graph shape read here; every field is optional on purpose. */
interface BootGraph {
  release?: { version?: unknown }
}

/**
 * Read the host release label published in the client boot graph.
 *
 * `window.__DSH_BOOT__.release.version` ships from `0.2.1-alpha.4` on and equals
 * the host's own client-modules version, which is the release label.
 * @returns the trimmed label, or `null` when the graph or the label is absent.
 */
export function readHostVersion(): string | null {
  try {
    const scope = globalThis as { window?: { __DSH_BOOT__?: BootGraph } } & { __DSH_BOOT__?: BootGraph }
    const boot = scope.window?.__DSH_BOOT__ ?? scope.__DSH_BOOT__
    const version = boot?.release?.version
    if (typeof version !== 'string') return null
    const trimmed = version.trim()
    return trimmed === '' ? null : trimmed
  } catch {
    // A frozen or proxied global must read as "no label", never as a crash.
    return null
  }
}

/** The query face `hostLine` needs: the real nav element, or a test stub. */
type TrailingScope = { querySelector?(selector: string): unknown } | null | undefined

/**
 * The host's panel-row structure line.
 *
 * A trailing span in the DOM is decisive; without one the boot label answers, so
 * a host that drops the span later still reads as legacy. Neither signal is
 * guessed at: no span and no parseable label is `legacy`.
 * @param nav - the panel-list nav (absent in node tests).
 * @returns `trailing` when the rows carry the slot, `legacy` otherwise.
 */
export function hostLine(nav?: TrailingScope): HostLine {
  let hasTrailing = false
  try {
    hasTrailing = nav?.querySelector?.(SEL.panelTrailing) != null
  } catch {
    // A stub whose query throws answers nothing; the label below is the fallback.
  }
  if (hasTrailing) return 'trailing'
  return isTrailingHost(readHostVersion()) ? 'trailing' : 'legacy'
}
