// Powerplay HD — skinned player playback helpers (LOD0 by default, LOD1/2 by distance).
import * as T from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { clone } from 'three/examples/jsm/utils/SkeletonUtils.js'

// material slot order exported by tools/make-hd-player.mjs
export const SLOT = { skin: 0, shirt: 1, trousers: 2, pads: 3, helmet: 4, gloves: 5, boots: 6, willow: 7 }

export async function loadTemplate(url) {
  const loader = new GLTFLoader()
  const gltf = await loader.loadAsync(url)
  return { scene: gltf.scene, animations: gltf.animations }
}

export function defaultColours(o = {}) {
  return [
    o.skin ?? 0xc98e68,
    o.shirt ?? 0x2156a8,
    o.trousers ?? 0x1b3f7a,
    o.pads ?? 0xe9e1cc,
    o.helmet ?? 0x132644,
    o.gloves ?? 0xe6dfcf,
    o.boots ?? 0x16181d,
    o.willow ?? 0xd9b472,
  ]
}

export function instantiate(template, colours = defaultColours(), { withBat = true, withHelmet = true } = {}) {
  const root = clone(template.scene)
  const meshes = []
  root.traverse((o) => {
    if (!o.isSkinnedMesh) return
    meshes.push(o)
    o.material = o.material.clone()
    const matName = o.material.name
    const idx = SLOT[matName]
    if (idx !== undefined && colours[idx] !== undefined) o.material.color.setHex(colours[idx])
    // Physically sensible matte roughness & low metalness so PMREM reflections stay natural
    o.material.metalness = matName === 'helmet' ? 0.12 : matName === 'boots' ? 0.08 : 0.0
    o.material.roughness =
      matName === 'helmet' ? 0.34
      : matName === 'boots' ? 0.46
      : matName === 'willow' ? 0.54
      : matName === 'skin' ? 0.72
      : 0.86
    o.material.envMapIntensity = matName === 'helmet' ? 0.75 : matName === 'boots' ? 0.45 : 0.28
    if (!withBat && matName === 'willow') o.visible = false
    if (!withHelmet && matName === 'helmet') o.visible = false
    o.castShadow = true
    o.receiveShadow = true
    o.frustumCulled = false
  })
  const mesh = meshes[0]
  const mixer = new T.AnimationMixer(root)
  const actions = new Map()
  for (const clip of template.animations) {
    const a = mixer.clipAction(clip)
    a.play()
    a.setEffectiveWeight(0)
    actions.set(clip.name, a)
  }
  const bones = {}
  root.traverse((o) => {
    if (o.isBone) bones[o.name] = o
  })
  let active = null
  let activeName = ''

  // Deterministic pose: set one clip at an exact time (used by the scripted stage).
  function pose(name, time) {
    const action = actions.get(name)
    if (!action) return
    if (active !== action) {
      for (const a of actions.values()) if (a !== action) a.setEffectiveWeight(0).stop()
      action.reset().setEffectiveWeight(1).setLoop(T.LoopRepeat, Infinity).play()
      active = action
      activeName = name
    }
    action.paused = true
    action.time = time
    mixer.update(0)
  }
  // Free-running loop with a crossfade (used for idle/liveliness).
  function play(name, { loop = true, fade = 0.16 } = {}) {
    const next = actions.get(name)
    if (!next) return null
    if (active === next && next.paused === false) return next
    next.reset()
    next.setLoop(loop ? T.LoopRepeat : T.LoopOnce, loop ? Infinity : 1)
    next.clampWhenFinished = true
    next.paused = false
    next.setEffectiveTimeScale(1)
    next.setEffectiveWeight(1)
    if (active && active !== next) active.fadeOut(fade)
    next.fadeIn(fade).play()
    active = next
    activeName = name
    return next
  }
  function update(dt) {
    mixer.update(dt)
  }
  return {
    root,
    mesh,
    bones,
    mixer,
    pose,
    play,
    update,
    get clip() {
      return activeName
    },
  }
}
