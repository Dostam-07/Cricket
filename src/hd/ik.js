// Powerplay HD — two-bone arm IK, bone aiming and foot locking helpers.
import * as T from 'three'

const V = (x, y, z) => new T.Vector3(x, y, z)
const _q = new T.Quaternion()
const _q2 = new T.Quaternion()
const _v = new T.Vector3()
const _v2 = new T.Vector3()

// Aim a bone so its local `localAxis` points along worldDir.
export function aimBone(bone, localAxis, worldDir) {
  if (!bone || !bone.parent) return
  bone.parent.updateWorldMatrix(true, false)
  _q.setFromRotationMatrix(bone.parent.matrixWorld)
  _v.copy(worldDir).applyQuaternion(_q.invert()).normalize()
  bone.quaternion.setFromUnitVectors(_v2.copy(localAxis).normalize(), _v)
}

function childAxis(bone, child) {
  return child.position.clone().normalize()
}

// Solve a two-bone arm (upper → fore → hand) to put the hand joint at target.
// `pole` is a world point the elbow should bend toward.
export function solveArmIK(bones, side, target, pole) {
  const upper = bones['upperArm' + side]
  const fore = bones['foreArm' + side]
  const hand = bones['hand' + side]
  if (!upper || !fore || !hand) return
  const dirU = childAxis(upper, fore)
  const dirF = childAxis(fore, hand)
  const L1 = fore.position.length()
  const L2 = hand.position.length()
  upper.updateWorldMatrix(true, false)
  const A = V().setFromMatrixPosition(upper.matrixWorld)
  const toT = V().subVectors(target, A)
  let d = toT.length()
  d = T.MathUtils.clamp(d, Math.abs(L1 - L2) + 0.004, L1 + L2 - 0.004)
  const dirT = toT.clone().normalize()
  const poleDir = V().subVectors(pole, A).normalize()
  const ortho = poleDir.sub(dirT.clone().multiplyScalar(poleDir.dot(dirT)))
  if (ortho.lengthSq() < 1e-6) ortho.set(0, -1, 0)
  ortho.normalize()
  const cosA = T.MathUtils.clamp((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1)
  const sinA = Math.sqrt(Math.max(0, 1 - cosA * cosA))
  const E = A.clone().addScaledVector(dirT, cosA * L1).addScaledVector(ortho, sinA * L1)
  aimBone(upper, dirU, E.clone().sub(A).normalize())
  fore.updateWorldMatrix(true, false)
  const B = V().setFromMatrixPosition(fore.matrixWorld)
  aimBone(fore, dirF, target.clone().sub(B).normalize())
  fore.updateWorldMatrix(true, false)
  hand.updateWorldMatrix(true, false)
}

// Aim the bat blade (weighted to the `bat` bone, blade along local -Y) along worldDir.
export function aimBat(bones, worldDir) {
  aimBone(bones.bat, V(0, -1, 0), worldDir)
}

// World position of a bone's head.
export function boneWorld(bone, out = V()) {
  bone.updateWorldMatrix(true, false)
  return out.setFromMatrixPosition(bone.matrixWorld)
}

// Ground the rig vertically so the lowest planted foot/toe rests cleanly on groundY.
export function lockFeet(rig, groundY = 0, clearance = 0.04) {
  if (!rig?.root || !rig.bones) return
  rig.root.position.y = groundY
  rig.root.updateMatrixWorld(true)
  let minY = Infinity
  for (const name of ['footL', 'footR', 'toeL', 'toeR']) {
    const b = rig.bones[name]
    if (!b) continue
    const y = boneWorld(b, _v).y
    if (y < minY) minY = y
  }
  if (Number.isFinite(minY)) {
    const delta = groundY + clearance - minY
    // Only snap when within plausible stance/stride offset to avoid pulling airborne jumps down
    if (Math.abs(delta) < 0.35) rig.root.position.y += delta
  }
}
