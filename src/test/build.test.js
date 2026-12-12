import { execFileSync } from 'node:child_process'
import { readFileSync, existsSync, readdirSync } from 'node:fs'
import { describe, it, expect, beforeAll } from 'vitest'

const readSrc = () => {
  const walk = dir =>
    readdirSync(dir, { withFileTypes: true }).flatMap(entry =>
      entry.isDirectory()
        ? entry.name === 'test'
          ? []
          : walk(`${dir}/${entry.name}`)
        : entry.name.endsWith('.js')
          ? [`${dir}/${entry.name}`]
          : []
    )
  return walk('src')
    .map(file => readFileSync(file, 'utf8'))
    .join('\n')
}

let html

beforeAll(() => {
  execFileSync('node', ['build.mjs'], { stdio: 'inherit' })
  html = readFileSync('dist/wind-turbine-explorer.html', 'utf8')
})

describe('single-file build', () => {
  it('exists and is one file', () => {
    expect(existsSync('dist/wind-turbine-explorer.html')).toBe(true)
  })

  it('has no external script or stylesheet', () => {
    expect(html).not.toMatch(/<script[^>]+src=/i)
    expect(html).not.toMatch(/<link[^>]+href=/i)
    expect(html).not.toMatch(/url\(https?:/i)
    expect(html).not.toMatch(/@import/i)
  })

  it('has no runtime asset requests in our own code', () => {
    expect(html).not.toMatch(/dist\/dev\.js/)
    expect(readSrc()).not.toMatch(/fetch\(|XMLHttpRequest|new Image\(/)
  })

  it('stays under 1.4 MB', () => {
    expect(html.length).toBeLessThan(1_400_000)
  })

  it('runs the app after the DOM it queries', () => {
    const mainAt = html.lastIndexOf('<main')
    const scriptAt = html.lastIndexOf('<script>')
    expect(mainAt).toBeGreaterThan(-1)
    expect(scriptAt).toBeGreaterThan(mainAt)
  })

  it('carries both disclaimers into the shipped file', () => {
    expect(html).toMatch(/educational purposes only/i)
    expect(html).toMatch(/information (is )?obtained from the internet/i)
  })
})
