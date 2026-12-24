import * as T from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { clone } from 'three/examples/jsm/utils/SkeletonUtils.js'
import playerBytes from './assets/player.glb'
import standBytes from './assets/pavilion.glb'
import bakedMap from './assets/stands.png'

const loader = new GLTFLoader()
const load = bytes => loader.parseAsync(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength), '')
const source = load(playerBytes).catch(error => {
  console.warn('Skinned kit unavailable, using articulated kit', error)
  return null
})
const cloth = new T.MeshStandardMaterial({vertexColors:true, roughness:0.74})
const variants = new Map()

export async function dress(player, colours) {
  const model = await source
  if (!model || player.disposed) return
  const kit = clone(model.scene).getObjectByName('Cricketer')
  const id = colours.join('/')
  if (!variants.has(id)) {
    const geometry = kit.geometry.clone()
    const palette = colours.map(c => new T.Color(c))
    const attr = geometry.attributes.color
    for (let i = 0; i < attr.count; i++) {
      const c = palette[Math.round(attr.getX(i) * 3)]
      attr.setXYZ(i, c.r, c.g, c.b)
    }
    variants.set(id, geometry)
  }
  kit.geometry = variants.get(id)
  kit.material = cloth
  kit.frustumCulled = false
  kit.castShadow = player.body.castShadow
  player.root.add(kit)
  const bones = kit.skeleton.bones
  const parts = [player.body, null, ...['sleeve','arm','thigh'].flatMap(part => player.limbs.map(l => l[part]))]
  for (const part of parts) {
    if (!part) continue
    // Keep the original FK targets and kit decals as attachments.
    part.layers.disableAll()
    part.castShadow = false
  }
  const mixer = new T.AnimationMixer(kit)
  const actions = new Map(model.animations.map(clip => [clip.name, mixer.clipAction(clip)]))
  const guide = kit.getObjectByName('Stroke')
  let active, last = 0
  player.rig = {
    kit,
    sample(name, clock, time) {
      const next = actions.get(name) || actions.get('drive')
      if (next !== active) {
        next.reset().setLoop(T.LoopOnce,1).setEffectiveWeight(1).play()
        next.clampWhenFinished = next.paused = true
        if (active) active.crossFadeTo(next, 0.15, false)
        active = next
      }
      active.time = clock
      mixer.update(T.MathUtils.clamp(time - last, 0, 0.085))
      last = time
      return guide.position
    },
    sync() {
      parts.forEach((part,i) => {
        if (!part) return
        bones[i].position.copy(part.position)
        bones[i].quaternion.copy(part.quaternion)
        bones[i].scale.copy(part.scale)
      })
    },
  }
  player.rig.sync()
}

export async function addPavilion(scene, fallback) {
  try {
    const [model, map] = await Promise.all([load(standBytes), new T.TextureLoader().loadAsync(bakedMap)])
    map.colorSpace = T.SRGBColorSpace
    const material = new T.MeshBasicMaterial({ map, side: T.DoubleSide })
    model.scene.traverse(node => { if (node.isMesh) node.material = material })
    scene.add(model.scene)
    fallback.forEach(m => { m.visible = false })
  } catch (error) { console.warn('Using unbaked stands', error) }
}
