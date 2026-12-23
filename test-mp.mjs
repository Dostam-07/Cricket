import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { NetClient } from './src/net.js'

const require = createRequire(import.meta.url)
const { createMultiplayerServer } = require('./mp-server.cjs')

test('multiplayer WebSocket server creates room, pairs host & guest, relays match packets, and cleans up on leave', async () => {
  const server = createMultiplayerServer()
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
  const port = server.address().port
  const wsUrl = `ws://127.0.0.1:${port}/ws`

  const host = new NetClient()
  const guest = new NetClient()
  try {
    const created = new Promise((res) => host.on('created', res))
    const peerJoined = new Promise((res) => host.on('peer_joined', res))
    const joined = new Promise((res) => guest.on('joined', res))
    const gotStart = new Promise((res) => guest.on('start_match', res))
    const gotDelivery = new Promise((res) => guest.on('delivery', res))
    const gotShot = new Promise((res) => host.on('shot', res))
    const gotPeerLeft = new Promise((res) => host.on('peer_left', res))

    await host.createRoom(wsUrl, { team: 'IND' })
    const cr = await created
    assert.match(cr.code, /^[A-Z0-9]{5}$/)

    await guest.joinRoom(wsUrl, cr.code, { team: 'AUS' })
    const jn = await joined
    const pj = await peerJoined
    assert.equal(jn.code, cr.code)
    assert.equal(pj.code, cr.code)

    // Relay match start, delivery, and shot bidirectionally
    host.send({ type: 'start_match', side: [0, 4], overs: '2' })
    const sm = await gotStart
    assert.deepEqual(sm.side, [0, 4])

    host.send({ type: 'delivery', mode: 4, line: 0.05, length: 7.8, around: true, label: 'Yorker' })
    const del = await gotDelivery
    assert.equal(del.label, 'Yorker')
    assert.equal(del.around, true)

    guest.send({ type: 'shot', shot: { angle: 0.4, t: 0.92, type: 1, style: 'helicopter' } })
    const sh = await gotShot
    assert.equal(sh.shot.style, 'helicopter')

    // Clean disconnect triggers peer_left notification
    guest.close()
    await gotPeerLeft
  } finally {
    host.close()
    guest.close()
    await new Promise((resolve) => server.close(resolve))
  }
})
