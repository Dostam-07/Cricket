// Zero-dependency HTTP + RFC 6455 WebSocket 1v1 Multiplayer Server for Powerplay Cricket 07
// Usage: npm run mp   (serves dist/ + ws://<host>:<port>/ws)

const http = require('http')
const fs = require('fs')
const path = require('path')
const crypto = require('crypto')
const { execSync } = require('child_process')

if (!fs.existsSync(path.join(__dirname, 'dist/index.html'))) {
  execSync('node build.cjs', { stdio: 'inherit' })
}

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
}

// --- Minimal RFC 6455 WebSocket framing ---
const WS_GUID = '258EAFA5-E914-47DA-95CA-C5AB0DC85B11'

function encodeFrame(str) {
  const payload = Buffer.from(str, 'utf8')
  const len = payload.length
  let header
  if (len < 126) {
    header = Buffer.alloc(2)
    header[0] = 0x81 // FIN + text frame
    header[1] = len
  } else if (len < 65536) {
    header = Buffer.alloc(4)
    header[0] = 0x81
    header[1] = 126
    header.writeUInt16BE(len, 2)
  } else {
    header = Buffer.alloc(10)
    header[0] = 0x81
    header[1] = 127
    header.writeBigUInt64BE(BigInt(len), 2)
  }
  return Buffer.concat([header, payload])
}

function sendJson(socket, obj) {
  if (!socket || socket.destroyed || !socket.writable) return
  try {
    socket.write(encodeFrame(JSON.stringify(obj)))
  } catch {}
}

function parseFrames(buffer, onMessage, onClose, onPing) {
  let offset = 0
  while (offset + 2 <= buffer.length) {
    const b0 = buffer[offset]
    const b1 = buffer[offset + 1]
    const opcode = b0 & 0x0f
    const masked = (b1 & 0x80) !== 0
    let len = b1 & 0x7f
    let pos = offset + 2
    if (len === 126) {
      if (pos + 2 > buffer.length) break
      len = buffer.readUInt16BE(pos)
      pos += 2
    } else if (len === 127) {
      if (pos + 8 > buffer.length) break
      len = Number(buffer.readBigUInt64BE(pos))
      pos += 8
    }
    const maskLen = masked ? 4 : 0
    if (pos + maskLen + len > buffer.length) break
    const mask = masked ? buffer.subarray(pos, pos + 4) : null
    pos += maskLen
    const raw = buffer.subarray(pos, pos + len)
    const out = Buffer.allocUnsafe(len)
    if (masked) {
      for (let i = 0; i < len; i++) out[i] = raw[i] ^ mask[i & 3]
    } else {
      raw.copy(out)
    }
    offset = pos + len
    if (opcode === 0x8) return { rest: Buffer.alloc(0), closed: true, trigger: onClose }
    if (opcode === 0x9) onPing?.(out)
    if (opcode === 0x1) onMessage(out.toString('utf8'))
  }
  return { rest: buffer.subarray(offset), closed: false }
}

// --- Rooms & Relay State ---
const rooms = new Map() // code -> { host, guest, meta }

function makeCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  let code = ''
  do {
    code = Array.from({ length: 5 }, () => chars[Math.floor(Math.random() * chars.length)]).join('')
  } while (rooms.has(code))
  return code
}

function detach(client) {
  if (!client.room) return
  const room = rooms.get(client.room)
  if (!room) {
    client.room = null
    return
  }
  const peer = room.host === client ? room.guest : room.host
  if (peer) sendJson(peer.socket, { type: 'peer_left' })
  rooms.delete(client.room)
  client.room = null
  client.role = null
}

function handleMessage(client, raw) {
  let msg
  try {
    msg = JSON.parse(raw)
  } catch {
    return
  }
  if (!msg || typeof msg.type !== 'string') return

  if (msg.type === 'ping') {
    return sendJson(client.socket, { type: 'pong', t: msg.t })
  }
  if (msg.type === 'create') {
    detach(client)
    const code = makeCode()
    rooms.set(code, { host: client, guest: null, meta: msg.meta || {} })
    client.room = code
    client.role = 'host'
    return sendJson(client.socket, { type: 'created', code, role: 'host' })
  }
  if (msg.type === 'join') {
    const code = String(msg.code || '').trim().toUpperCase()
    const room = rooms.get(code)
    if (!room) return sendJson(client.socket, { type: 'error', message: 'Room not found: ' + code })
    if (room.guest) return sendJson(client.socket, { type: 'error', message: 'Room is full: ' + code })
    detach(client)
    room.guest = client
    client.room = code
    client.role = 'guest'
    sendJson(client.socket, { type: 'joined', code, role: 'guest', meta: room.meta })
    sendJson(room.host.socket, { type: 'peer_joined', code, meta: msg.meta || {} })
    return
  }
  if (msg.type === 'leave') {
    detach(client)
    return
  }
  // Relay every gameplay event directly to the other player in the same room
  if (client.room) {
    const room = rooms.get(client.room)
    if (!room) return
    const peer = room.host === client ? room.guest : room.host
    if (peer) sendJson(peer.socket, { ...msg, from: client.role })
  }
}

function createMultiplayerServer() {
  const server = http.createServer((req, res) => {
    const clean = (req.url || '/').split('?')[0]
    if (clean === '/health') {
      res.writeHead(200, { 'Content-Type': 'application/json' })
      res.end(JSON.stringify({ ok: true, rooms: rooms.size }))
      return
    }
    const file = path.join(dist, clean === '/' ? 'index.html' : clean)
    if (!file.startsWith(dist) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
      res.writeHead(404)
      res.end('Not found')
      return
    }
    res.writeHead(200, {
      'Content-Type': mime[path.extname(file)] || 'application/octet-stream',
      'Cache-Control': 'no-cache',
    })
    fs.createReadStream(file).pipe(res)
  })

  server.on('upgrade', (req, socket) => {
    const key = req.headers['sec-websocket-key']
    if (!key) {
      socket.destroy()
      return
    }
    const accept = crypto.createHash('sha1').update(key + WS_GUID).digest('base64')
    socket.write(
      'HTTP/1.1 101 Switching Protocols\r\n' +
        'Upgrade: websocket\r\n' +
        'Connection: Upgrade\r\n' +
        'Sec-WebSocket-Accept: ' +
        accept +
        '\r\n\r\n',
    )
    const client = { socket, room: null, role: null }
    let buf = Buffer.alloc(0)
    socket.on('data', (chunk) => {
      buf = Buffer.concat([buf, chunk])
      const res = parseFrames(
        buf,
        (text) => handleMessage(client, text),
        () => {
          detach(client)
          socket.end()
        },
        (data) => {
          if (!socket.destroyed && socket.writable) {
            const pong = Buffer.alloc(2 + data.length)
            pong[0] = 0x8a
            pong[1] = data.length
            data.copy(pong, 2)
            socket.write(pong)
          }
        },
      )
      buf = res.rest
      if (res.closed) {
        detach(client)
        socket.end()
      }
    })
    socket.on('close', () => detach(client))
    socket.on('error', () => detach(client))
  })

  return server
}

if (require.main === module) {
  const port = Number(process.env.PORT || 4173)
  const server = createMultiplayerServer()
  server.listen(port, '0.0.0.0', () => {
    console.log(`Powerplay Cricket 07 Multiplayer Server`)
    console.log(`  Open locally:  http://localhost:${port}`)
    console.log(`  WebSocket API: ws://localhost:${port}/ws`)
  })
}

module.exports = { createMultiplayerServer, rooms }
