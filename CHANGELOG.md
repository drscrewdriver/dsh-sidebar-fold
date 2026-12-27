# Changelog

## 0.1.36 (2026-12-27)

**正式版**：与 `0.1.36-rc.2` 同构建转正（代码一致，经 rc 通道验证）。

- **修正 rc.1 的 prepack 验证失败**：`scripts/verify.mjs` 仍断言 engines 上界 `<0.4.0-0`，`npm publish` 的 prepack `verify` 报错，rc.1 从未上 npm；改为 `<0.5.0-0` 后换号 rc.2 重发。

## 0.1.36-rc.1 (2026-12-27)

- **DSH 0.4.0 适配（rc 预发布）**：`engines.dsh` 与 `@deepseek-ai/dsh-*` peer 上界抬到 `<0.5.0-0`；0.4.0 枚举追加到 peer 清单，scripts/hosts.mjs 单源同步。

## 0.1.35 — 2026-12-16

- 宿主 0.3.0-rc.2：`scripts/hosts.mjs` 枚举追加 `0.3.0-rc.2`（`dsh-client-ui-settings` peer 与 engines.dsh 由 sync-hosts 重生成），`npm run hosts:check` 0 漂移。

## 0.1.34 — 2026-12-16

- B 切片：BDD 镜像 `bdd/client/host-line.feature` 对应 `src/client/host-line.ts`；本版无额外内容提交。

## 0.1.34-rc.1 — 2026-12-16

- 预发布：BDD 镜像 `bdd/client/host-line.feature` 与本切片同 commit；正式版为同构建双发。

## 0.1.33 — 2026-12-14

- B 切片：BDD 镜像 `bdd/index.feature` 对应 `src/index.js`；本版无额外内容提交。

## 0.1.33-rc.1 — 2026-12-14

- 预发布：BDD 镜像 `bdd/index.feature` 与本切片同 commit；正式版为同构建双发。

## 0.1.32 — 2026-12-14

- B 切片：BDD 镜像 `bdd/client/star-row-copy.feature` 对应 `src/client/star-row-copy.ts`；本版无额外内容提交。

## 0.1.32-rc.1 — 2026-12-14

- 预发布：BDD 镜像 `bdd/client/star-row-copy.feature` 与本切片同 commit；正式版为同构建双发。

## 0.1.31 — 2026-12-14

- B 切片：BDD 镜像 `bdd/client/settings-card.feature` 对应 `src/client/settings-card.ts`；本版无额外内容提交。

## 0.1.31-rc.1 — 2026-12-14

- 预发布：BDD 镜像 `bdd/client/settings-card.feature` 与本切片同 commit；正式版为同构建双发。

## 0.1.30 — 2026-12-14

- B 切片：BDD 镜像 `bdd/client/menu-entry.feature` 对应 `src/client/menu-entry.ts`；本版无额外内容提交。

## 0.1.30-rc.1 — 2026-12-14

- 预发布：BDD 镜像 `bdd/client/menu-entry.feature` 与本切片同 commit；正式版为同构建双发。

## 0.1.29 — 2026-12-14

- B 切片：BDD 镜像 `bdd/client/locales.feature` 对应 `src/client/locales.ts`；本版无额外内容提交。

## 0.1.29-rc.1 — 2026-12-14

- 预发布：BDD 镜像 `bdd/client/locales.feature` 与本切片同 commit；正式版为同构建双发。

## 0.1.28 — 2026-12-14

- B 切片：BDD 镜像 `bdd/client/index.feature` 对应 `src/client/index.ts`；本版无额外内容提交。

## 0.1.28-rc.1 — 2026-12-14

- 预发布：BDD 镜像 `bdd/client/index.feature` 与本切片同 commit；正式版为同构建双发。

## 0.1.27 — 2026-12-14

- B 切片：BDD 镜像 `bdd/client/fold.feature` 对应 `src/client/fold.ts`；本版无额外内容提交。

## 0.1.27-rc.1 — 2026-12-14

- 预发布：BDD 镜像 `bdd/client/fold.feature` 与本切片同 commit；正式版为同构建双发。

## 0.1.26 — 2026-12-14

- B 切片：BDD 镜像 `bdd/client/constants.feature` 对应 `src/client/constants.ts`；本版无额外内容提交。

## 0.1.26-rc.1 — 2026-12-14

- 预发布：BDD 镜像 `bdd/client/constants.feature` 与本切片同 commit；正式版为同构建双发。

## 0.1.25 — 2026-12-13

- 依赖上界放开：engines.dsh 抬到 <0.4.0-0（宿主 0.3.0-rc.1 可直接装载）。
- 纯声明面变更，工具契约、参数与输出 schema 均未改动。

## 0.1.24 (2026-12-03)

**新增：包根 `icon.svg`（插件页卡片/列表图标）。**

- 之前宿主读不到任何包图标，插件页一直回落 `PluginArtworkDefault`（青蓝 DS 拼块）。本版补 `icon.svg` + `package.json` 的 `icon: "icon.svg"` + `files` 白名单。
- 图形：36×36 viewBox，深靛渐变底板（`#4561EE→#324DE2`）+ 白色描边面板、左分栏、两行条目、底部向上 chevron——对齐插件真实语义「列表向上收起，只留 More 行」。
- 打包校验：`npm pack --dry-run` 确认 `icon.svg` 进 tarball（791 B）。
- 本次只覆盖 bundle 面（插件页），侧栏内嵌图标与收录站 tile 未动。

## 0.1.21 (2026-11-27)

**特性：设置页入口行支持上下键调整顺序。**

- 发版节奏：`0.1.21-rc.1` 先行、验证通过后转正式 `0.1.21`。本段即正式版说明。

- 新增 `makeKeyboardRow()`：行加 `tabindex=0`，`ArrowUp`/`ArrowDown` 越界直接 return（首末行不回绕、不报错）、合法移动 `preventDefault()` 挡页面滚动，随后走与拖动**相同**的 `reorderLabels` + `applyConfig` → `paint()` → `commit()` 链路，两套顺序语义不会打架。
- 焦点恢复（本特性的主难点）：`commit()` 在保存确认后还会异步再 `paint()` 一次，故单纯在按键处 rAF 聚焦会被第二次重建打掉。改为模块级 `pendingFocusLabel` + **在 `paint()` 内** rAF 聚焦目标行（按 `data-dshsf-row` 定位，新增 `ATTR.rowLabel`），由 `commit()` 的最终 paint 后清空。焦点跟随**被移动的那一行**（而非它原来的邻居），连续两次 Arrow 会把同一行继续上移/下移，而不是来回弹。
- 回归测试：`tests/settings-keyboard.test.ts` 新增 4 条断言锁越界、`preventDefault`、共用链路、跨 paint 焦点恢复；套件 66/66 通过。
- rc 实测（farm 3121）：合成 `KeyboardEvent` 连按两次（第二次直接派发给 `document.activeElement`，不再手工 focus），焦点全程留在被移动行的 DIV（`data-dshsf-row` 匹配），`preventDefault` 生效，行序每次都变；首行 ArrowUp / 末行 ArrowDown 无移动、无报错；F5 后顺序保持；`data-slot-error` 0 个。

## 0.1.20 (2026-11-27)

**修复：设置卡片入口行「写了拖动却拖不动」的死代码。**

- 发版节奏：`0.1.20-rc.1` 先行、验证通过后转正式 `0.1.20`。

- 根因：`makeDraggableRow()` 把 `let source = ''` 声明在函数体内，每次调用生成一个 per-row 闭包；`dragstart` 写的是源行自己的 `source`，而 `dragover`/`drop` 挂在目标行、读的是目标行自己恒为 `''` 的 `source` → 早退且不 `preventDefault()` → 浏览器不放行 drop，全程不报错。
- 改法：`dragSource` 提为模块级共享会话状态；`dragstart` 补 `dataTransfer.setData('text/plain', label)`（Safari/部分宿主缺它不触发 drop）；`drop`/`dragend` 清空状态防残留。拖动与侧边栏继续共用 `reorderLabels` + `applyConfig` → `paint()` → `commit()` 同一链路。
- 回归测试：`tests/settings-drag.test.ts` 新增 4 条断言锁闭包作用域、`preventDefault`、`setData`、状态清理；套件 62/62 通过。
- rc 实测（farm 3121，0.1.19-rc.1 产物上复现修复）：合成 HTML5 DnD 把「自动化任务→插件」视觉序 `[插件,自动化任务]→[自动化任务,插件]`，`dragover.defaultPrevented=true`、`dataTransfer` 有值；F5 后新序保持；拖动后三档按钮点击照常切换；`data-slot-error` 0 个。

## 0.1.19 (2026-11-27)

**修复：设置面板失活三版本（0.1.16–0.1.18）的根因 + 设置卡片页底排序。**

- 发版节奏：`0.1.19-rc.1` 先行（CI 成功、npm `rc` dist-tag 指向 rc.1、`latest` 保持 0.1.18），rc 验证通过后转正式 `0.1.19`。本段即正式版说明。

- 根因：`settings-card.ts` 用 `./star-row-copy.ts` 的符号，但拼接式 bundle 的 `MODULES` 清单漏了该副本；`stripRelativeImports` 删掉 import 后 bundle 照样能 parse、单测全绿，浏览器半体却在运行时抛 `ReferenceError`，宿主把崩掉的 slot 塞进 `data-slot-error` —— 页面只表现为「设置卡片整段不出现」。已把 `star-row-copy.ts` 补进 `MODULES`（leaf-first），插件详情页设置卡片恢复渲染。
- 防复发：build 期新增「相对 import ⊆ MODULES」闸，凡被 `./x.ts` 引用却未拼接的模块直接 build 失败；已做破坏自证（移除该模块 → exit 1 并点名 `star-row-copy.ts`，还原 → exit 0，产物 `lib/client.js` 7 modules / 130749 chars）。
- 设置卡片位置：宿主把详情页 section 写死为 `README → config → components → version → source`，卡片夹在 README 与组件列表之间；容器 `detailSections` 是 flex column，纯 CSS `order:99`（`section[data-plugin-config]`，避开行详情页的 div 容器）把配置卡片压到页底，不碰宿主 DOM。
- rc 实测（farm 3121，装 rc.1）：插件详情页设置卡片恢复渲染并落在页底（`section[data-plugin-config]` computed `order=99`），star-row 出现，拖「自动化任务↔插件」视觉序翻转成功且 F5 持久，三档按钮点击不受影响，`data-slot-error` 0 个。
- 门禁：lint / typecheck / 58 tests / build / verify / surface-classes 全绿。

## 0.1.18 (2026-11-27)

**修复：0.1.17 真机回归——「更多」飘到列首、拖动方向反 / 拖不动。**

- 缺陷 1（更多飘顶）：「更多」按钮的父节点是 `span.moreAnchor`，不是 `div._panelEntry`，`foldTarget()` 原样返回 button；rank 写在 button 上无效，而真正的 flex item（span）留在 `order:0`，比其它行的 `1..N` 都小 → 顶到列首。改法：新增 `flexItemOf()` 从 `foldTarget` 结果向上走到 `.panelList` 的直接子节点，rank 落在真 flex item；并把列内非本行的 chrome（moreAnchor 等）补 `rank = 行数 + 1`，不再留默认 `order:0`。
- 缺陷 2/3（方向反 / 拖不动）：`drop` 用 `rowsOf(nav)` 的 DOM 序算新序，但用户按视觉序（`style.order`）拖；两序相反时移动量互相抵消。改法：`drop` 改从 `orderedRows(all, config.orderLabels)`（当前屏幕所见）算 `reorderLabels`。
- 回归测试：`tests/order-apply.test.ts` 新增 `nested()` 桩（DOM 序与视觉序互逆 + header 在 span 里）与 3 条断言（moreAnchor 拿最大 rank 且 button 不写、互逆序下拖动能换序、清空时含 chrome 全部撤 rank）。共 58/58 通过。
- 真机复验（farm 0.2.2-rc.3 / 3121）：moreAnchor `order=3`、`top=184`（列内最大，稳在列尾）；拖「插件→自动化任务」视觉序 `[自动化任务,插件]→[插件,自动化任务]`，拖回可还原；F5 刷新后顺序保持；控制台 0 错误。

## 0.1.17 (2026-11-27)

**修复：拖动排序只有反馈、顺序不变。**

- 根因：0.1.16 的 `applyOrder` 用 `parent.insertBefore(row, next)` 搬 DOM 节点。宿主 0.2.2 起每行按钮各自包在 `div._panelEntry` 里（`SidebarRoot.tsx:78`），`next` 属于另一个父节点 → DOM 抛 `NotFoundError` → 被 `try` 静默吞掉 → 拖动高亮有、松手列顺序没变；顺序落盘了也永远不生效。
- 改法：改用 CSS `order`，写在每行 **wrapper** 上（`.panelList` 是 `display:flex;flex-direction:column`）。不搬宿主节点、React 重渲染后依然成立、只在值变化时写，`orderLabels` 清空即撤掉，卸载/HMR 一并清理；「更多」header 的 rank 恒为最大值，仍是折叠开关。
- 拖动绑定从按钮挪到行 wrapper（该行就是 flex item，落在右侧 pin 留白上也能命中），并在`drop` 时清掉 source 再算新序。
- 设置卡同一处修复：原来 drop 后把新行 append 到卡片末尾（旧行还在 → 列表看着「没变」且重复），现在统一走 `applyConfig({orderLabels})` → `paint()` → `commit({orderLabels})`；卡片行的类从「拖动反馈」换成拖柄类（此前每行常驻 `opacity:.45`，读起来像禁用）。
- 新增 `tests/order-apply.test.ts`（5 条，锁「只写 rank、不搬节点、幂等、清空可撤」）+ `tests/order.test.ts` 反回归断言（`fold.ts` 运行代码里不得出现 `insertBefore`）。

## 0.1.16 (2026-11-27)

**侧边栏入口行排序：除「更多」外全部可拖，顺序持久化到 Config。**

- `orderLabels`（volatile Config 字段，缺省 `[]` = 宿主 DOM 原序）：侧边栏行内 DnD 与设置卡片 DnD 两面共享同一来源与写路径。
- 新增纯函数 `reorderLabels` / `orderedRows`；`applyFold` 用幂等 `insertBefore` 重排，抗 MutationObserver 自激；「更多」header 恒固定末尾，折叠开关不变。
- 设置卡入口行加拖柄，drop 后 `commit({orderLabels})`；`index.ts` 把侧栏拖动经 `subscribeOrder` 桥接回同一 scope 落盘。
- 10 语字典 + locale 元数据同步新增 `settings.rowDrag` / `rowDragHint`；新增 `scripts/check-surface-classes.mjs` 并接进 prepack。
- **发版事故记录**：本版本的 CI release 运行以 `npm error 409 Cannot publish over previously staged version "0.1.16"` 失败
  （同一版本一旦进入 npm staged 状态，重推同 tag 必失败），最终由本地 `npm publish` 补发、GitHub Release 事后回填。
  0.1.15 同型。→ 结论：修发版失败必须换版本号，不要重推已有 tag（v0.1.17 即由此而来）。

## 0.1.15

- 设置面新增 star 快车道行（单源 _tools/star-row 生成，10 语；GitHub 单色图标 + 仓库直达链接 + 一句工程话术，整行可点，无弹窗无打断）。
- 附带 CI 修复：本包无线标签时直接收工，不再空等读侧滞后。

## 0.1.14

- **CI 发版通道**：新增 `.github/workflows/release.yml`，打 tag 后由 GitHub Actions 依次完成
  版本对齐、门禁、`npm pack --dry-run`、幂等检查、`npm publish`、`dsh-*` 线标签同步与
  GitHub Release（带 `Latest` 徽标）。
- **`scripts/release-notes.mjs`**：Release 正文生成器，优先级
  `RELEASE-NOTES-v<ver>.md` > `CHANGELOG.md` 版本节 > tag 提交信息；正文短于 80 字符或命中
  空壳标记时拒绝写入，避免发布空壳 Release。
- **README 新增 Releases 一节**：写清本地 6 步与 CI 4 步的分界、dry_run 预演方式，以及
  幂等重跑与线标签降级行为。
- 本文件为首次引入；之后每个版本在顶部新增一节，CI 从该节取 Release 正文。

## 0.1.13

- 折叠标记落在 panelEntry 包装层，避免与宿主行级 class 冲突（issue #2）。
- 新增第 10 种 runtime 字典 `pt`（巴西葡萄牙语），locale 文件与门禁同步到 10 种。
- README.pt.md 镜像翻译，`files[]` 收录。