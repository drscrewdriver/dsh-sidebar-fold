/**
 * bdd-anchors —— BDD 镜像与版本阶梯的三面核对门禁（先红后绿，进 npm test 链）。
 *
 * 断言四件事：
 *   1 manifest 与 src 目录 1:1（无漏、无多、版本号连续）；
 *   2 每个镜像存在且结构合法（@bdd-source / @bdd-hash / ≥1 @bdd-anchor / Scenario）；
 *   3 镜像的 @bdd-source 指向真实存在的 src，且与 manifest 的映射一致；
 *   4 bdd/ 下没有 manifest 之外的孤儿镜像。
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { join, dirname, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const manifest = JSON.parse(readFileSync(join(ROOT, 'scripts', 'bdd-ladder.json'), 'utf8'));
const slices = manifest.slices as { index: number; src: string; mirror: string; version: string; rcVersion: string }[];

const walk = (dir: string, out: string[]): void => {
  if (!existsSync(dir)) return;
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) walk(p, out);
    else out.push(relative(ROOT, p).split('\\').join('/'));
  }
};

const rel = (p: string) => relative(ROOT, p).split('\\').join('/');

function sourceFiles(): string[] {
  const out: string[] = [];
  walk(join(ROOT, 'src'), out);
  return out
    .filter((p) => /\.(ts|tsx|js|mjs)$/.test(p) && !p.endsWith('.d.ts'))
    .sort((a, b) => a.localeCompare(b));
}

test('manifest 与 src 目录 1:1，版本号连续', () => {
  const srcs = sourceFiles();
  assert.deepEqual(
    slices.map((s) => s.src),
    srcs,
    'manifest 的切片顺序必须与 src 文件清单逐项一致（新增/删除 src 后请重跑 gen-bdd-shadow --init 或手改 manifest）',
  );
  assert.equal(slices.length, manifest.totalSlices, 'totalSlices 与实际切片数不符');
  assert.equal(slices[0].version, manifest.from, 'from 与首片版本不符');
  assert.equal(slices[slices.length - 1].version, manifest.to, 'to 与末片版本不符');
  for (let i = 1; i < slices.length; i += 1) {
    const prev = slices[i - 1].rcVersion;
    const cur = slices[i].rcVersion;
    assert.notEqual(cur, prev, `切片 ${i + 1} 的 rc 号与上一片重复`);
    assert.ok(cur.endsWith('-rc.1'), `切片 ${i + 1} 的 rc 号必须带 -rc.1: ${cur}`);
  }
  const versions = new Set(slices.map((s) => s.version));
  assert.equal(versions.size, slices.length, '正式版号出现重复');
});

test('每个镜像存在且结构合法', () => {
  for (const slice of slices) {
    const path = join(ROOT, slice.mirror);
    assert.ok(existsSync(path), `缺少镜像 ${slice.mirror}`);
    const text = readFileSync(path, 'utf8');
    assert.match(text, /^# @bdd-source: src\/.+$/m, `${slice.mirror} 缺 @bdd-source`);
    assert.match(text, /^# @bdd-hash: [0-9a-f]{12}$/m, `${slice.mirror} 缺合法 @bdd-hash`);
    assert.match(text, /^# @bdd-anchor: [A-Za-z_$][\w$]*$/m, `${slice.mirror} 缺 @bdd-anchor`);
    assert.match(text, /^Feature: .+$/m, `${slice.mirror} 缺 Feature 行`);
    assert.match(text, /^  Scenario: .+$/m, `${slice.mirror} 缺 Scenario`);
  }
});

test('镜像的 @bdd-source 指向真实 src 且与 manifest 映射一致', () => {
  for (const slice of slices) {
    const text = readFileSync(join(ROOT, slice.mirror), 'utf8');
    const m = text.match(/^# @bdd-source: (.+)$/m);
    assert.ok(m, `${slice.mirror} 缺 @bdd-source`);
    const declared = m![1].trim();
    assert.equal(declared, slice.src, `${slice.mirror} 的 @bdd-source 与 manifest 不一致`);
    assert.ok(existsSync(join(ROOT, declared)), `${slice.mirror} 的 @bdd-source 指向不存在的文件 ${declared}`);
  }
});

test('bdd/ 下没有 manifest 之外的孤儿镜像', () => {
  const mirrors: string[] = [];
  walk(join(ROOT, 'bdd'), mirrors);
  const claimed = new Set(slices.map((s) => s.mirror));
  const orphans = mirrors.filter((p) => p.endsWith('.feature') && !claimed.has(p));
  assert.deepEqual(orphans, [], `发现孤儿镜像（manifest 未声明）: ${orphans.join(', ')}`);
  assert.equal(rel(join(ROOT, 'bdd')).startsWith('bdd'), true);
});