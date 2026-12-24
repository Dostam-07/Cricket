// Lightweight browser WebSocket client for 1v1 online rooms + deterministic event sync.

export function defaultWsUrl() {
  if (typeof location === 'undefined') return 'ws://localhost:4173/ws'
  if (location.protocol === 'http:' || location.protocol === 'https:') {
    const proto = location.protocol === 'https:' ? 'wss:' : 'ws:'
    return `${proto}//${location.host}/ws`
  }
  return 'ws://localhost:4173/ws'
}

export class NetClient {
  constructor() {
    this.ws = null
    this.room = null
    this.role = null // 'host' | 'guest'
    this.connected = false
    this.peerConnected = false
    this.handlers = new Map()
  }

  on(type, fn) {
    this.handlers.set(type, fn)
    return this
  }

  emit(msg) {
    const fn = this.handlers.get(msg.type)
    if (fn) fn(msg)
    const any = this.handlers.get('*')
    if (any) any(msg)
  }

  connect(url = defaultWsUrl()) {
    return new Promise((resolve, reject) => {
      if (this.ws && this.connected) return resolve(this)
      this.close()
      let settled = false
      let ws
      try {
        ws = new WebSocket(url)
      } catch (e) {
        return reject(new Error('Invalid WebSocket URL: ' + url))
      }
      this.ws = ws
      const timer = setTimeout(() => {
        if (!settled) {
          settled = true
          try { ws.close() } catch {}
          reject(new Error('Could not reach multiplayer server at ' + url))
        }
      }, 4500)
      ws.onopen = () => {
        clearTimeout(timer)
        settled = true
        this.connected = true
        resolve(this)
      }
      ws.onmessage = (ev) => {
        let msg
        try { msg = JSON.parse(ev.data) } catch { return }
        if (msg.type === 'created') {
          this.room = msg.code
          this.role = 'host'
          this.peerConnected = false
        } else if (msg.type === 'joined') {
          this.room = msg.code
          this.role = 'guest'
          this.peerConnected = true
        } else if (msg.type === 'peer_joined') {
          this.peerConnected = true
        } else if (msg.type === 'peer_left') {
          this.peerConnected = false
        }
        this.emit(msg)
      }
      ws.onerror = () => {
        if (!settled) {
          clearTimeout(timer)
          settled = true
          reject(new Error('Could not connect. Run "npm run mp" to start the multiplayer server.'))
        }
      }
      ws.onclose = () => {
        this.connected = false
        this.ws = null
        this.emit({ type: 'disconnected' })
      }
    })
  }

  send(msg) {
    if (!this.ws || this.ws.readyState !== 1) return false
    try {
      this.ws.send(JSON.stringify(msg))
      return true
    } catch {
      return false
    }
  }

  createRoom(url, meta = {}) {
    return this.connect(url).then(() => {
      this.send({ type: 'create', meta })
    })
  }

  joinRoom(url, code, meta = {}) {
    return this.connect(url).then(() => {
      this.send({ type: 'join', code: String(code || '').trim().toUpperCase(), meta })
    })
  }

  sendTossSync(payload) {
    return this.send({ type: 'toss_sync', ...payload })
  }

  sendRematchReq(meta = {}) {
    return this.send({ type: 'rematch_req', meta })
  }

  sendRematchAck(accept = true) {
    return this.send({ type: 'rematch_ack', accept: !!accept })
  }

  close() {
    if (this.ws) {
      try {
        this.send({ type: 'leave' })
        this.ws.close()
      } catch {}
    }
    this.ws = null
    this.room = null
    this.role = null
    this.connected = false
    this.peerConnected = false
  }
}

export const net = new NetClient()
