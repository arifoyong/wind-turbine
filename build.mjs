import { build } from 'esbuild'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'

const JS_TAG = '<script type="module" src="dist/dev.js"></script>'
const CSS_TAG = '<link rel="stylesheet" href="src/styles.css">'
const OUT = 'dist/wind-turbine-explorer.html'

const [js, css] = await Promise.all([
  build({
    entryPoints: ['src/main.js'],
    bundle: true,
    format: 'iife',
    minify: true,
    platform: 'browser',
    target: ['es2020'],
    legalComments: 'none',
    write: false,
  }),
  build({
    entryPoints: ['src/styles.css'],
    bundle: true,
    minify: true,
    write: false,
  }),
])

const jsText = js.outputFiles[0].text.replace(/<\/script/gi, '<\\/script')
const cssText = css.outputFiles[0].text

let html = readFileSync('index.html', 'utf8')

const replaceOnce = (source, needle, replacement, label) => {
  const hits = source.split(needle).length - 1
  if (hits !== 1) {
    throw new Error(`build: expected exactly one ${label} tag in index.html, found ${hits}`)
  }
  return source.replace(needle, () => replacement)
}

html = replaceOnce(html, CSS_TAG, `<style>${cssText}</style>`, 'stylesheet')
html = replaceOnce(html, JS_TAG, `<script>${jsText}</script>`, 'module script')

mkdirSync('dist', { recursive: true })
writeFileSync(OUT, html)

const kb = (Buffer.byteLength(html) / 1024).toFixed(0)
console.log(`build: wrote ${OUT} (${kb} kB)`)
