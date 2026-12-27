/**
 * hosts.mjs —— 宿主版本枚举的**唯一事实源**。
 *
 * 枚举口径（2026-10-24 复核后收紧）：**只声明「更多」行真实存在的宿主**。
 * 本插件的挂载前提是宿主侧边栏同时具备三组锚点：
 *   ① `_panelList` / `_panelRow`        面板列表
 *   ② `_moreAnchor` + `aria-haspopup="menu"`  「更多」行（折叠头）
 *   ③ `sidebar.panellist.actions`        菜单席位（折叠后菜单仍要能开合）
 *
 * 逐版本取证（unpkg 直读各版本发布的 client 半，脚本 `_scratch/probe-sidebar-versions.mjs`）：
 *
 *   0.1.0-rc.8   17K  ①②③ 全无
 *   0.1.1-rc.2   17K  全无
 *   0.1.2-rc.1   18K  全无
 *   0.1.5-rc.3   22K  仅 ①
 *   0.1.7-rc.2   32K  仅 ①
 *   0.2.0-rc.2   32K  仅 ①
 *   0.2.1-rc.1   32K  仅 ①
 *   0.2.1-rc.2   32K  仅 ①
 *   0.2.1-rc.3   37K  ①②③ 全有   ← 唯一可声明（rc.3 批次时点）
 *   0.2.1-rc.4   ——   与 rc.3 同形（slot-catalog/docs 零 diff，source-analysis v0.2.1-rc.4 四件套） ← 2026-10-28 入列
 *
 * 结论：**「更多」行自 0.2.1-rc.3 起才出现**。0.1.5～0.2.1-rc.2 虽然有面板列表，
 * 但没有折叠头，插件在这些线上走 `rescan()` 的静默降级（不注入、不改坏侧栏）；
 * 声明它们只会让用户装上一个不工作的插件，故一律不声明。
 *
 * 升级流程：本数组加版本 → `node scripts/sync-hosts.mjs --write` → farm 格浏览器冒烟 →
 * 发版。本数组与由它生成的三处声明（package.json peerDependencies / package.json
 * engines.dsh / dsh.plugin.json engines.dsh）**禁止手改**。
 *
 * 声明形状（2026-11-14 版本上下限改造，用户裁定，与 dsh-date-wrapper /
 * dsh-cookie-cleaner 批次同口径）：
 *   - engines.dsh 发 {@link enginesRange} 有界区间：下限＝本枚举起点（不硬编码，
 *     防「下限写贵了静默丢老线」——dsh-arrowkey-nav 的事故形态），上限 `<0.5.0-0`；
 *   - peerDependencies 保持**逐 rc 枚举**（{@link peerRange}）：npm/pnpm 解析默认
 *     不带 includePrerelease，区间会放过判定面而漏掉中间 rc，导致 ERESOLVE。
 */



/** 全部声明支持的宿主 rc（冻结；新增只在此处追加）。 */
export const supportedHosts = Object.freeze([
  // 「更多」行首次出现于 0.2.1-rc.3；host-farm 格 + 真实浏览器 DOM 已实测
  // （三档对齐、折叠翻转、设置卡写入四条通路）。
  '0.2.1-rc.3',
  // rc.4（2026-10-28 入列）：契约面与 rc.3 零 diff，「更多」行同在；DOM 锚点未单独复测，不入 domVerifiedHosts
  '0.2.1-rc.4', '0.2.1-rc.5',
  '0.2.2-rc.1',
  // 0.2.2 线：行被 `div._panelEntry` 包裹并自带避让宿主图钉控件，「隐藏到更多」
  // 就是宿主的取消固定（2026-11-14 读包内 src 取证，DOM 冒烟见 README 的宿主矩阵）。
  '0.2.2-rc.2', '0.2.2-rc.3',
  // rc.4 / rc.5（2026-11-19 入列）：契约面与 rc.3 零 diff（gate blob
  // 2e4ca5736a77、slot-catalog 617b47fe2f29、SESSION_FORMAT_VERSION=4 全同），
  // rc.3→rc.4 的 packages/client 是纯版本号 bump，rc.5 只改
  // ui-settings-web-search 的搜索页文案与 AUTO 项——侧栏 DOM 锚点零变更。
  '0.2.2-rc.4', '0.2.2-rc.5',
  '0.3.0-alpha.1', '0.3.0-rc.1', '0.3.0-rc.2',
  // 0.4.0 line: adapted 2026-12-27 (timer std:timer, readBytes, compaction validation, LLM /types)
  '0.4.0-alpha.1',
  '0.4.0-alpha.2',
  '0.4.0-alpha.3',
  '0.4.0-rc.1',
])

/** peerDependencies 共用的枚举串（精确枚举无暗坑，逐 rc 单列）。 */
export const peerRange = supportedHosts.join(' || ')

/**
 * engines.dsh 的有界区间（2026-11-14 版本上下限改造）：下限由 {@link supportedHosts}
 * 起点推导（0.2.1-rc.3 —「更多」行首次出现的宿主），上限 `<0.5.0-0`，即 0.2.x/0.3.x 全窗口
 * 内的新 rc 不必发版即被接纳。宿主侧判定带 `includePrerelease: true`，区间口径安全。
 */
export const enginesRange = `>=${supportedHosts[0]} <0.5.0-0`

/** 本地开发与矩阵默认宿主（devDependencies 若引入宿主包一律钉这里）。 */
export const developmentHost = '0.2.1-rc.5'

/** 实测过 DOM 锚点的宿主（其余线在浏览器冒烟前只是声明面候选）。 */
export const domVerifiedHosts = Object.freeze([
  '0.2.1-rc.3',
  // 2026-11-14 farm 格实测：toggle 挂载 / 折叠标记落在 `_panelEntry` 上 / 三档写入 /
  // “隐藏到更多→取消固定”与“拉回→菜单固定”双向都通（截图+DOM 取证）。
  '0.2.2-rc.3',
])

/**
 * peer 闸门指向的宿主子包。本插件的 client 半只经 `dsh.client.inject` 等
 * `@deepseek-ai/dsh-client-ui-settings`（其 `configForms` 服务提供设置面），
 * 因此该包与宿主 `@deepseek-ai/dsh` 同线逐版发布，纳入托管枚举。
 */
export const hostPeerPackages = Object.freeze([
  '@deepseek-ai/dsh-client-ui-settings',
])

/**
 * Assert a manifest's peerDependencies carry exactly the packages of
 * {@link hostPeerPackages}. Values are not checked here: `sync-hosts.mjs` owns
 * them (its check mode fails on drift, `--write` repairs it).
 * @param peers - the manifest's `peerDependencies` object.
 */
export function assertHostPeers(peers) {
  const actual = Object.keys(peers ?? {}).sort()
  const expected = [...hostPeerPackages].sort()
  if (actual.join(',') !== expected.join(',')) {
    throw new Error(`peerDependencies 集合与 hosts.mjs 不一致：${actual.join(',')} ≠ ${expected.join(',')}`)
  }
}
