const fs = require('fs')
const path = require('path')
const esbuild = require('esbuild')

const read = (x) => fs.readFileSync(x, 'utf8')
const b64 = (x) => fs.readFileSync(x).toString('base64')
const ensure = (d) => fs.mkdirSync(d, { recursive: true })

// 1. Bundle application JavaScript (used by both dist/ and single-file bundle)
const bundled = esbuild.buildSync({
  entryPoints: ['src/main.js'],
  bundle: true,
  loader: { '.glb': 'binary', '.png': 'dataurl' },
  minify: true,
  write: false,
  target: 'es2020',
  legalComments: 'none',
})
const js = bundled.outputFiles[0].text

const licenses = ['three', '@fontsource/inter']
  .map((n) => read('node_modules/' + n + '/LICENSE'))
  .join('\n')
  .replaceAll('--', '—')

const baseCss = () =>
  read('src/tokens.css') + '\n' + read('src/style.css') + '\n' + read('src/broadcast.css') + '\n' + read('src/international.css') + '\n' + read('src/polish.css')

const htmlShell = read('src/template.html')

// 2. Multi-file dist/ build (Option 2: clean separated assets for fast loading & expansion)
ensure('dist/assets/fonts')
const fontWeights = [500, 700, 900]
const distFonts = fontWeights
  .map((w) => {
    const file = `inter-latin-${w}-normal.woff2`
    fs.copyFileSync(path.join('node_modules/@fontsource/inter/files', file), path.join('dist/assets/fonts', file))
    return `@font-face{font-family:Inter;font-weight:${w};font-display:swap;src:url(assets/fonts/${file}) format('woff2')}`
  })
  .join('\n')

fs.copyFileSync('cover.png', 'dist/assets/cover.png')
fs.writeFileSync('dist/app.css', distFonts + '\n' + baseCss().replace('COVER', 'assets/cover.png'))
fs.writeFileSync('dist/app.js', js)
fs.writeFileSync(
  'dist/index.html',
  htmlShell
    .replace('<style>/*css*/</style>', '<link rel="stylesheet" href="app.css">')
    .replace('<script>/*game*/</script>', '<script src="app.js" defer></script>')
    .replace('LICENSES', () => licenses),
)

// 3. Single-file offline fallback build (Powerplay-International.html)
const inlineFonts = fontWeights
  .map(
    (w) =>
      `@font-face{font-family:Inter;font-weight:${w};src:url(data:font/woff2;base64,${b64(
        'node_modules/@fontsource/inter/files/inter-latin-' + w + '-normal.woff2',
      )})}`,
  )
  .join('')

fs.writeFileSync(
  'Powerplay-International.html',
  htmlShell
    .replace('/*css*/', () => inlineFonts + baseCss().replace('COVER', 'data:image/png;base64,' + b64('cover.png')))
    .replace('/*game*/', () => js.replace(/<\/script/gi, '<\\/script'))
    .replace('LICENSES', () => licenses),
)

const kb = (f) => (fs.statSync(f).size / 1024).toFixed(0) + ' KB'
console.log(
  `Built dist/ (index.html ${kb('dist/index.html')}, app.css ${kb('dist/app.css')}, app.js ${kb('dist/app.js')}) + Powerplay-International.html (${kb('Powerplay-International.html')})`,
)

// 4. Powerplay HD renderer (Phase 1 delivery stage) — streamed assets, multi-file only.
ensure('dist-hd/assets')
const hd = esbuild.buildSync({
  entryPoints: ['src/hd/main.js'],
  bundle: true,
  minify: true,
  write: false,
  target: 'es2020',
  legalComments: 'none',
}).outputFiles[0].text
fs.writeFileSync('dist-hd/app.js', hd)
fs.writeFileSync('dist-hd/hd.css', read('src/hd/hd.css'))
fs.writeFileSync('dist-hd/index.html', read('src/hd/template.html'))
for (const lod of ['lod0', 'lod1', 'lod2']) {
  const src = 'src/assets/hd/player-' + lod + '.glb'
  if (fs.existsSync(src)) fs.copyFileSync(src, 'dist-hd/assets/player-' + lod + '.glb')
}
console.log(`Built dist-hd/ (app.js ${kb('dist-hd/app.js')}, player-lod0.glb ${kb('dist-hd/assets/player-lod0.glb')})`)

// 5. Canvas 2D fallback build (render-2d -> dist-2d/) — zero WebGL required.
ensure('dist-2d')
const r2d = esbuild.buildSync({
  entryPoints: ['src/render2d/main.js'],
  bundle: true,
  minify: true,
  write: false,
  target: 'es2020',
  legalComments: 'none',
}).outputFiles[0].text
fs.writeFileSync('dist-2d/app.js', r2d)
fs.writeFileSync('dist-2d/2d.css', read('src/render2d/2d.css'))
fs.writeFileSync('dist-2d/index.html', read('src/render2d/template.html'))
console.log(`Built dist-2d/ (app.js ${kb('dist-2d/app.js')})`)
