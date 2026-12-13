import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { describe, it } from 'node:test'

// Every theme defines every colour token: a token missing in `.dark` would silently
// fall back to its light value (e.g. dark text on a dark card).
const css = readFileSync(new URL('../src/app/globals.css', import.meta.url), 'utf8')

const block = (selector: string) => {
   const start = css.indexOf(`${selector} {`)
   assert.ok(start >= 0, `${selector} block not found`)
   const body = css.slice(start, css.indexOf('}', start))
   return new Set([...body.matchAll(/(--[\w-]+)\s*:/g)].map((m) => m[1]))
}

// Tokens that are not colours and may live only in :root.
const SHARED = new Set(['--radius'])

describe('theme tokens', () => {
   const light = block(':root')
   const dark = block('.dark')

   it('dark defines every light colour token', () => {
      const missing = [...light].filter((t) => !SHARED.has(t) && !dark.has(t))
      assert.deepEqual(missing, [])
   })

   it('dark defines no token that light lacks', () => {
      assert.deepEqual([...dark].filter((t) => !light.has(t)), [])
   })

   it('every token used by @theme exists in both themes', () => {
      const theme = css.slice(css.indexOf('@theme inline {'), css.indexOf('}', css.indexOf('@theme inline {')))
      const used = [...theme.matchAll(/var\((--[\w-]+)\)/g)].map((m) => m[1]).filter((t) => !t.startsWith('--font-'))
      const undefinedTokens = [...new Set(used)].filter((t) => !light.has(t) || (!SHARED.has(t) && !dark.has(t)))
      assert.deepEqual(undefinedTokens, [])
   })
})
