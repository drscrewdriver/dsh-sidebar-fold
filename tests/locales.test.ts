/**
 * The runtime dictionary contract: one key set (zh is the source of truth) in
 * every shipped language, and region tags resolve to their base language.
 *
 * These assertions fail if a dictionary drifts out of key parity, ships an empty
 * string, or if `pickDictionary` stops matching language prefixes.
 *
 * Run: `npm test`.
 */
import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { dictionaries, en, languages, pickDictionary, zh, type LocaleKey } from '../src/client/locales.ts'

const zhKeys: LocaleKey[] = Object.keys(zh) as LocaleKey[]

describe('locale dictionaries', () => {
  it('ships ten languages', () => {
    assert.equal(languages.length, 10)
    assert.deepEqual(Object.keys(dictionaries).sort(), [...languages].sort())
  })

  it('keeps every dictionary on the zh key set', () => {
    for (const lang of languages) {
      const keys = Object.keys(dictionaries[lang]).sort()
      assert.deepEqual(keys, [...zhKeys].sort(), `key set drifted in "${lang}"`)
    }
  })

  it('never ships an empty or whitespace-only string', () => {
    for (const lang of languages) {
      for (const key of zhKeys) {
        const value = dictionaries[lang][key]
        assert.equal(typeof value, 'string', `${lang}.${key} is not a string`)
        assert.notEqual(value.trim(), '', `${lang}.${key} is blank`)
      }
    }
  })

  it('resolves region tags to their base language', () => {
    assert.equal(pickDictionary('zh-CN'), dictionaries.zh)
    assert.equal(pickDictionary('ja-JP'), dictionaries.ja)
    assert.equal(pickDictionary('DE'), dictionaries.de)
    assert.equal(pickDictionary('pt-BR'), dictionaries.pt)
  })

  it('falls back to English for an empty or unknown tag', () => {
    assert.equal(pickDictionary(''), en)
    assert.equal(pickDictionary('xx-YY'), en)
    assert.equal(pickDictionary('klingon'), en)
  })
})
