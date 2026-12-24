// Original Powerplay kit and stadium assets. Run with Node 22+ after editing.
import * as T from 'three'
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js'
import { mkdirSync, writeFileSync } from 'node:fs'
import { deflateSync, crc32 } from 'node:zlib'

globalThis.FileReader = class {
  readAsArrayBuffer(blob) {
    blob.arrayBuffer().then(data => {
      this.result = data
      this.onloadend()
    })
  }
}
mkdirSync('src/assets', { recursive: true })
async function exportGLB(name, scene, animations = []) {
  const data = await new GLTFExporter().parseAsync(scene, { binary: true, animations })
  writeFileSync('src/assets/' + name + '.glb', Buffer.from(data))
}

// Mesh in local segment coordinates. Bones receive the same two-joint
// solutions as the pitch-side actor. The spine blends through the waist.
const positions = [], joints = [], weights = [], indices = [], colourSlots = []
const boneNames = ['Hips','Spine','LeftUpper','RightUpper','LeftFore','RightFore','LeftThigh','RightThigh']
const bones = boneNames.map(name => Object.assign(new T.Bone(), { name }))
bones[0].add(bones[1])
bones[1].position.y = 0.21
function shape(joint, rings, n = 16) {
  const first = positions.length / 3
  rings.forEach(([y, radius, depth, slot], i) => {
    for (let k = 0; k < n; k++) {
      const angle = k * 2 * Math.PI / n
      positions.push(radius * Math.cos(angle), y, depth * Math.sin(angle))
      const w = joint ? 0 : T.MathUtils.clamp((y - 0.12) / 0.32, 0, 1)
      joints.push(joint, 1, 0, 0)
      weights.push(1 - w, w, 0, 0)
      colourSlots.push(slot, 0, 0)
      if (!i) continue
      const a = first + (i - 1) * n + k, b = first + (i - 1) * n + (k + 1) % n
      indices.push(a, a+n, b, b, a+n, b+n)
    }
  })
}
shape(0, [
  [-0.13,0.09,0.09,0],[0,0.2,0.176,0],[0.035,0.19,0.18,0],
  [0.042,0.205,0.19,1],[0.073,0.207,0.196,1],[0.084,0.2,0.19,1],
  [0.17,0.2,0.194,1],[0.26,0.224,0.213,1],[0.38,0.25,0.23,1],
  [0.465,0.277,0.217,1],[0.52,0.26,0.194,1],[0.57,0.15,0.142,1],
  [0.58,0.107,0.117,2],[0.6,0.094,0.11,2],[0.607,0.084,0.089,3],[0.69,0.077,0.083,3]
], 24)
for (let i=0; i<2; i++) {
  shape(2+i, [[-0.56,0.04,0.04,3],[-0.45,0.059,0.061,3],[-0.16,0.072,0.072,3],
    [-0.15,0.086,0.086,2],[-0.09,0.087,0.087,2],[-0.07,0.087,0.087,1],
    [0.28,0.099,0.096,1],[0.5,0.094,0.09,1],[0.64,0.075,0.067,1],[0.73,0.005,0.005,1]])
  shape(4+i,[[-0.5,0.041,0.04,2],[-0.35,0.043,0.044,2],[-0.34,0.04,0.04,3],
    [0.12,0.061,0.062,3],[0.46,0.059,0.06,3],[0.58,0.028,0.03,3]])
  shape(6+i,[[-0.57,0.054,0.05,0],[-0.46,0.078,0.081,0],[-0.3,0.087,0.089,0],
    [0.15,0.104,0.108,0],[0.46,0.113,0.116,0],[0.58,0.082,0.079,0]])
}
const geo = new T.BufferGeometry()
geo.setIndex(indices)
geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
geo.setAttribute('skinIndex', new T.Uint16BufferAttribute(joints, 4))
geo.setAttribute('skinWeight', new T.Float32BufferAttribute(weights, 4))
geo.setAttribute('color', new T.Float32BufferAttribute(colourSlots.map(x=>x/3), 3))
geo.computeVertexNormals()
const mesh = new T.SkinnedMesh(geo,new T.MeshStandardMaterial({ vertexColors:true,roughness:0.8 }))
mesh.name = 'Cricketer'
mesh.add(...bones.filter(b=>!b.parent))
mesh.bind(new T.Skeleton(bones))
const guide = new T.Object3D()
guide.name = 'Stroke'
mesh.add(guide)
const scene = new T.Scene()
scene.add(mesh)
// Stroke.position encodes the three IK controls in order: lift, swing, wrist roll.
// All clips share the same strike key. Shots remain resampleable at any frame rate.
const styles = {
  stance:[0,0,0], drive:[1,0.18,0.12], loft:[1.12,0.26,0.19], block:[0.71,0.08,0.018],
  advance:[1.08,0.23,0.14], scoop:[0.65,-0.26,0.42], reverse:[0.87,-0.38,-0.52],
  helicopter:[1.2,0.5,0.72], uppercut:[1.14,-0.3,0.4], pull:[1.08,0.36,-0.26]
}
const clips = Object.entries(styles).map(([name,[lift,twist,roll]])=>{
  const times = [0,0.18,0.46,0.56,0.67,0.74,0.86,1]
  const controls = [[0,0,0],[lift*0.32,0,0],[lift,0,0],[lift,0.09,roll*0.15],
    [lift,0.5,0],[lift,0.72,roll*0.45],[lift,0.94,roll],[lift,1,roll*0.85]]
  const quats = [0,-0.4,-1,-0.8,0,0.7,1,0.82].flatMap(a=>
    new T.Quaternion().setFromEuler(new T.Euler(0,twist*a,roll*a*0.23)).toArray())
  return new T.AnimationClip(name,1,[
    new T.VectorKeyframeTrack('Stroke.position',times,controls.flat()),
    new T.QuaternionKeyframeTrack('Spine.quaternion',times,quats)
  ])
})
await exportGLB('player',scene,clips)

// Static stadium fascia and roof undersides. Bake skylight falloff, roof
// occlusion and ribs once, to a small RGB lightmap sampled by both bands.
const stands = new T.Scene()
for(const [top,base,h,y] of [[85,86,2.58,12.7],[88,101,1.65,23.1],[87,87,0.79,23.74]]) {
  const band = new T.Mesh(new T.CylinderGeometry(top,base,h,144,1,true),new T.MeshBasicMaterial({side:T.DoubleSide}))
  band.position.y = y
  stands.add(band)
}
await exportGLB('pavilion',stands)
function word(n){ const b=Buffer.alloc(4); b.writeUInt32BE(n); return b }
function chunk(label,bytes) {
  const data=Buffer.concat([Buffer.from(label),bytes])
  return Buffer.concat([word(bytes.length),data,word(crc32(data))])
}
const w=1024,h=64, raster=Buffer.alloc(h*(w*3+1))
for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const rib=Math.pow(Math.abs(Math.cos(x*Math.PI*96/w)),22)
  const occlusion=0.35+0.65*Math.sin(Math.PI*y/h)**0.5
  const light=occlusion*(1-0.47*rib)*(1-0.22*Math.sin(x*Math.PI*2/w))
  for(let i=0;i<3;i++) raster[y*(w*3+1)+x*3+1+i]=Math.round([114,140,170][i]*light)
}
writeFileSync('src/assets/stands.png',Buffer.concat([
  Buffer.from('89504e470d0a1a0a','hex'),
  chunk('IHDR',Buffer.concat([word(w),word(h),Buffer.from([8,2,0,0,0])])),
  chunk('IDAT',deflateSync(raster)),chunk('IEND',Buffer.alloc(0))
]))
