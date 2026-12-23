const http = require('http')
const fs = require('fs')
const path = require('path')
const { execSync } = require('child_process')

execSync('node build.cjs', { stdio: 'inherit' })

const dist = path.resolve(__dirname, 'dist')
const mime = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
  '.json': 'application/json',
  '.glb': 'model/gltf-binary',
}

const port = Number(process.env.PORT || 4173)
http
  .createServer((req, res) => {
    const clean = (req.url || '/').split('?')[0]
    const file = path.join(dist, clean === '/' ? 'index.html' : clean)
    if (!file.startsWith(dist) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
      res.writeHead(404)
      res.end('Not found')
      return
    }
    const ext = path.extname(file)
    res.writeHead(200, { 'Content-Type': mime[ext] || 'application/octet-stream', 'Cache-Control': 'no-cache' })
    fs.createReadStream(file).pipe(res)
  })
  .listen(port, () => console.log(`Powerplay Cricket 07 dev server running at http://localhost:${port}`))
