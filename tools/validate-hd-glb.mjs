// Validates Powerplay HD player GLB assets against the Phase 1 rig & LOD spec.
// Usage: node tools/validate-hd-glb.mjs
import fs from 'node:fs'
import path from 'node:path'

const REQUIRED_SLOTS = ['skin', 'shirt', 'trousers', 'pads', 'helmet', 'gloves', 'boots', 'willow']
const REQUIRED_CLIPS = ['RunUp', 'Gather', 'Delivery', 'FollowThrough', 'Stance', 'FrontDrive', 'BackPull', 'Block', 'KeeperTake']
const BUDGETS = {
  lod0: { minTris: 12000, maxTris: 28000, maxKB: 8192 },
  lod1: { minTris: 2000, maxTris: 10000, maxKB: 4096 },
  lod2: { minTris: 500, maxTris: 3500, maxKB: 2048 },
}

function readGlbJson(file) {
  const buf = fs.readFileSync(file)
  if (buf.readUInt32LE(0) !== 0x46546c67) throw new Error(`${file}: invalid GLB magic`)
  const chunkLen = buf.readUInt32LE(12)
  const chunkType = buf.readUInt32LE(16)
  if (chunkType !== 0x4e4f534a) throw new Error(`${file}: missing JSON chunk`)
  return { sizeKB: +(buf.length / 1024).toFixed(1), json: JSON.parse(buf.subarray(20, 20 + chunkLen).toString('utf8')) }
}

let ok = true
for (const [lod, budget] of Object.entries(BUDGETS)) {
  const file = path.join('src/assets/hd', `player-${lod}.glb`)
  if (!fs.existsSync(file)) {
    console.error(`MISSING: ${file}`)
    ok = false
    continue
  }
  const { sizeKB, json } = readGlbJson(file)
  const bones = json.skins?.[0]?.joints?.length || 0
  const mats = (json.materials || []).map((m) => m.name)
  const clips = (json.animations || []).map((a) => a.name)
  const texCount = (json.textures || []).length
  let tris = 0
  for (const mesh of json.meshes || []) {
    for (const prim of mesh.primitives || []) {
      const idx = prim.indices !== undefined ? json.accessors?.[prim.indices]?.count || 0 : 0
      tris += idx ? idx / 3 : (json.accessors?.[prim.attributes?.POSITION]?.count || 0) / 3
    }
  }
  const missingSlots = REQUIRED_SLOTS.filter((s) => !mats.includes(s))
  const missingClips = lod === 'lod0' ? REQUIRED_CLIPS.filter((c) => !clips.includes(c)) : []
  const warnings = []
  if (tris < budget.minTris || tris > budget.maxTris) warnings.push(`tris ${tris} outside ${budget.minTris}-${budget.maxTris}`)
  if (sizeKB > budget.maxKB) warnings.push(`size ${sizeKB} KB > ${budget.maxKB} KB`)
  if (missingSlots.length) warnings.push(`missing slots: ${missingSlots.join(',')}`)
  if (missingClips.length) warnings.push(`missing clips: ${missingClips.join(',')}`)
  if (texCount === 0) warnings.push('no PBR texture maps (graybox prototype)')
  console.log(`${lod.toUpperCase()} | ${sizeKB} KB | ${Math.round(tris)} tris | ${bones} bones | ${mats.length} slots | ${clips.length} clips | ${texCount} textures${warnings.length ? ' | NOTE: ' + warnings.join('; ') : ' | OK'}`)
}
process.exit(ok ? 0 : 1)
