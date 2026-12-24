// Separate Cricket 07 style camera libraries for batting and bowling.
// facing: -1 = bowler-end (default broadcast: aiming right goes right on screen)
//         +1 = batter-end (behind the batter: aiming right goes right on screen)

export const batCameras = [
  { id: 'broadcast', name: 'Broadcast', desc: 'High telephoto bowler-end with dynamic zoom', facing: -1, hideKeeper: false },
  { id: 'close', name: 'Batter Close', desc: 'Over-the-shoulder view to read swing & spin', facing: 1, hideKeeper: true },
  { id: 'pro', name: 'Pro Low', desc: 'Wide behind-stumps view for arcs & shuffle', facing: 1, hideKeeper: true },
  { id: 'high', name: 'End-On High', desc: 'Elevated batter-end to spot gaps in the field', facing: 1, hideKeeper: true },
  { id: 'side', name: 'Side-On TV', desc: 'Square profile to judge pitch length & bounce', facing: -1, hideKeeper: false },
  { id: 'bowler', name: 'Bowler End', desc: 'Low behind the bowler arm for release sight', facing: -1, hideKeeper: false },
]

export const bowlCameras = [
  { id: 'broadcast', name: 'Broadcast', desc: 'High telephoto bowler-end with dynamic zoom', facing: -1, hideKeeper: false },
  { id: 'close', name: 'Bowler Close', desc: 'Classic Cricket 07 behind-the-bowler chase cam', facing: -1, hideKeeper: false },
  { id: 'low', name: 'Low Run-Up', desc: 'Dramatic pitch-level action behind the umpire', facing: -1, hideKeeper: false },
  { id: 'tactical', name: 'High Tactical', desc: 'Elevated view for yorkers, bouncers & gaps', facing: -1, hideKeeper: false },
  { id: 'batter', name: 'Batter End', desc: 'Watch your own deliveries swing in at the bat', facing: 1, hideKeeper: true },
  { id: 'side', name: 'Side-On TV', desc: 'Square profile to dial in exact bounce height', facing: -1, hideKeeper: false },
]

export const getCamPreset = (batting, index) => {
  const list = batting ? batCameras : bowlCameras
  const i = Math.max(0, Math.min(list.length - 1, Number(index) || 0))
  return list[i]
}

export const defaultCamPrefs = () => ({
  batCam: 0,
  bowlCam: 0,
  height: 0,   // -1.5m to +3.5m vertical offset
  zoom: 0,     // -10 to +12 FOV offset (negative = tighter zoom)
  follow: true, // cut to boundary chase cam after bat contact
})
