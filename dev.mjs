import { context } from 'esbuild'

const ctx = await context({
  entryPoints: ['src/main.js'],
  bundle: true,
  format: 'iife',
  outfile: 'dist/dev.js',
  sourcemap: true,
  target: ['es2020'],
})

await ctx.watch()
const server = await ctx.serve({ servedir: '.', port: 3000 })
console.log(`dev: http://localhost:${server.port}`)
