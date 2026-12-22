import * as THREE from 'three'
import type { AgentId } from './types'

export type DuckPersonality = 'code' | 'dreamer' | 'leader' | 'thinker' | 'chill' | 'security'

export interface DuckRig {
  group: THREE.Group
  head: THREE.Group
  leftWing: THREE.Mesh
  rightWing: THREE.Mesh
  leftLeg: THREE.Group
  rightLeg: THREE.Group
  packetMesh: THREE.Mesh
  ringMesh: THREE.Mesh
}

export interface DuckSpec {
  personality: DuckPersonality
  bodyColor: number
  bellyColor?: number
  agentId?: AgentId
  scale?: number
}

export const AGENT_PERSONALITY_MAP: Record<AgentId, { personality: DuckPersonality; bodyColor: number }> = {
  agent1: { personality: 'code', bodyColor: 0xffd95a },
  agent2: { personality: 'dreamer', bodyColor: 0xffe07d },
  architect: { personality: 'thinker', bodyColor: 0xffd24c },
  pragmatist: { personality: 'chill', bodyColor: 0xffe066 },
  critic: { personality: 'security', bodyColor: 0xffcf40 },
  judge: { personality: 'leader', bodyColor: 0xffd84d },
}

function createDuckFeatherTexture(baseHex: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = 128
  canvas.height = 128
  const ctx = canvas.getContext('2d')!
  const c = new THREE.Color(baseHex)
  ctx.fillStyle = `#${c.getHexString()}`
  ctx.fillRect(0, 0, 128, 128)

  // Soft plush feather speckles
  for (let i = 0; i < 120; i++) {
    const x = (i * 37) % 128
    const y = (i * 59) % 128
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255, 255, 255, 0.14)' : 'rgba(180, 110, 20, 0.08)'
    ctx.beginPath()
    ctx.arc(x, y, 2.5 + (i % 3), 0, Math.PI * 2)
    ctx.fill()
  }

  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

function addLeg(billMat: THREE.Material, xOffset: number): THREE.Group {
  const legGroup = new THREE.Group()
  legGroup.position.set(xOffset, 0.24, 0.02)

  const shin = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.05, 0.22, 8), billMat)
  shin.position.y = -0.1
  shin.castShadow = true
  legGroup.add(shin)

  // Cute webbed duck foot
  const foot = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.06, 0.26), billMat)
  foot.position.set(0, -0.21, 0.08)
  foot.castShadow = true
  legGroup.add(foot)

  return legGroup
}

function addEyesAndExpression(
  head: THREE.Group,
  personality: DuckPersonality,
  darkMat: THREE.Material,
  whiteMat: THREE.Material,
): void {
  const cheekMat = new THREE.MeshStandardMaterial({ color: 0xfb7185, roughness: 0.7 })
  const cheekL = new THREE.Mesh(new THREE.SphereGeometry(0.058, 10, 8), cheekMat)
  cheekL.scale.set(1.2, 0.7, 0.4)
  cheekL.position.set(-0.23, -0.02, 0.28)
  const cheekR = cheekL.clone()
  cheekR.position.x = 0.23
  head.add(cheekL, cheekR)

  if (personality === 'dreamer') {
    // Sleepy curved closed eyes
    const lidGeo = new THREE.TorusGeometry(0.065, 0.018, 8, 14, Math.PI)
    const leftLid = new THREE.Mesh(lidGeo, darkMat)
    leftLid.position.set(-0.14, 0.05, 0.34)
    leftLid.rotation.z = Math.PI
    const rightLid = leftLid.clone()
    rightLid.position.x = 0.14
    head.add(leftLid, rightLid)
    return
  }

  // Glossy expressive eyes + bright white catchlights
  const eyeGeo = new THREE.SphereGeometry(0.064, 12, 10)
  const shineGeo = new THREE.SphereGeometry(0.022, 8, 8)

  const leftEye = new THREE.Mesh(eyeGeo, darkMat)
  leftEye.position.set(-0.14, 0.06, 0.33)
  const leftShine = new THREE.Mesh(shineGeo, whiteMat)
  leftShine.position.set(-0.12, 0.085, 0.385)

  const rightEye = new THREE.Mesh(eyeGeo, darkMat)
  rightEye.position.set(0.14, 0.06, 0.33)
  const rightShine = new THREE.Mesh(shineGeo, whiteMat)
  rightShine.position.set(0.16, 0.085, 0.385)

  if (personality === 'chill') {
    // Playful wink on right eye
    const wink = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.028, 0.03), darkMat)
    wink.position.set(0.14, 0.06, 0.36)
    wink.rotation.z = -0.18
    head.add(leftEye, leftShine, wink)
    return
  }

  head.add(leftEye, leftShine, rightEye, rightShine)

  // Focused / determined eyebrows for CodeDuck & LeaderDuck
  if (personality === 'code' || personality === 'leader') {
    const browGeo = new THREE.BoxGeometry(0.12, 0.026, 0.03)
    const browL = new THREE.Mesh(browGeo, darkMat)
    browL.position.set(-0.14, 0.15, 0.35)
    browL.rotation.z = -0.18
    const browR = new THREE.Mesh(browGeo, darkMat)
    browR.position.set(0.14, 0.15, 0.35)
    browR.rotation.z = 0.18
    head.add(browL, browR)
  }
}

function addPersonalityOutfit(
  group: THREE.Group,
  head: THREE.Group,
  personality: DuckPersonality,
  darkMat: THREE.Material,
  whiteMat: THREE.Material,
): void {
  if (personality === 'code') {
    // Chunky gaming headphones with glowing neon cyan/purple accents
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.39, 0.05, 10, 20, Math.PI), darkMat)
    band.position.set(0, 0.05, 0)
    const cupGeo = new THREE.CylinderGeometry(0.13, 0.13, 0.09, 14)
    const cupL = new THREE.Mesh(cupGeo, darkMat)
    cupL.rotation.z = Math.PI / 2
    cupL.position.set(-0.39, 0.02, 0)
    const cupR = cupL.clone()
    cupR.position.x = 0.39

    const ledMat = new THREE.MeshStandardMaterial({
      color: 0xa855f7,
      emissive: 0x9333ea,
      emissiveIntensity: 0.9,
    })
    const ringGeo = new THREE.TorusGeometry(0.095, 0.018, 8, 16)
    const ringL = new THREE.Mesh(ringGeo, ledMat)
    ringL.rotation.y = Math.PI / 2
    ringL.position.set(-0.44, 0.02, 0)
    const ringR = ringL.clone()
    ringR.position.x = 0.44

    head.add(band, cupL, cupR, ringL, ringR)
    return
  }

  if (personality === 'dreamer') {
    // Cozy navy-blue hoodie cowl + blanket wrap around body
    const hoodieMat = new THREE.MeshStandardMaterial({ color: 0x3b5998, roughness: 0.78 })
    const hood = new THREE.Mesh(
      new THREE.SphereGeometry(0.41, 16, 14, 0, Math.PI * 2, 0, Math.PI * 0.72),
      hoodieMat,
    )
    hood.rotation.x = -0.35
    hood.position.set(0, 0.04, -0.05)
    head.add(hood)

    const sweater = new THREE.Mesh(new THREE.CylinderGeometry(0.43, 0.49, 0.44, 16), hoodieMat)
    sweater.position.set(0, 0.52, 0)
    sweater.castShadow = true
    group.add(sweater)
    return
  }

  if (personality === 'leader') {
    // Crisp white collar + navy blue tie + golden boss crown
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.38, 0.14, 14), whiteMat)
    collar.position.set(0, 0.76, 0.04)
    const tieMat = new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.45 })
    const tie = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.34, 4), tieMat)
    tie.rotation.x = Math.PI
    tie.position.set(0, 0.56, 0.42)
    group.add(collar, tie)

    const crownMat = new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      emissive: 0xd97706,
      emissiveIntensity: 0.25,
      metalness: 0.45,
      roughness: 0.25,
    })
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.16, 6), crownMat)
    crown.position.set(0, 0.42, 0)
    head.add(crown)
    return
  }

  if (personality === 'thinker') {
    // Round black spectacles + tiny smart vest
    const frameGeo = new THREE.TorusGeometry(0.105, 0.018, 8, 18)
    const glassL = new THREE.Mesh(frameGeo, darkMat)
    glassL.position.set(-0.14, 0.06, 0.38)
    const glassR = new THREE.Mesh(frameGeo, darkMat)
    glassR.position.set(0.14, 0.06, 0.38)
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.02, 0.02), darkMat)
    bridge.position.set(0, 0.06, 0.38)
    head.add(glassL, glassR, bridge)

    const vestMat = new THREE.MeshStandardMaterial({ color: 0x10b981, roughness: 0.7 })
    const vest = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.46, 0.34, 14), vestMat)
    vest.position.set(0, 0.48, -0.02)
    group.add(vest)
    return
  }

  if (personality === 'chill') {
    // Backwards red baseball cap + cool collar
    const capMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.55 })
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(0.37, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.52),
      capMat,
    )
    dome.position.set(0, 0.1, -0.01)
    const brim = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.045, 0.26), capMat)
    brim.position.set(0, 0.14, -0.34)
    brim.rotation.x = 0.12
    head.add(dome, brim)
    return
  }

  if (personality === 'security') {
    // Sharp black sunglasses + dark blazer & tie (Duke the Security / Critic)
    const shadeMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.15, metalness: 0.6 })
    const shadeL = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.1, 0.05), shadeMat)
    shadeL.position.set(-0.13, 0.06, 0.38)
    const shadeR = shadeL.clone()
    shadeR.position.x = 0.13
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.028, 0.04), shadeMat)
    bar.position.set(0, 0.09, 0.38)
    head.add(shadeL, shadeR, bar)

    const suitMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.6 })
    const blazer = new THREE.Mesh(new THREE.CylinderGeometry(0.43, 0.47, 0.42, 14), suitMat)
    blazer.position.set(0, 0.5, 0)
    const redTie = new THREE.Mesh(
      new THREE.ConeGeometry(0.07, 0.28, 4),
      new THREE.MeshStandardMaterial({ color: 0xf43f5e }),
    )
    redTie.rotation.x = Math.PI
    redTie.position.set(0, 0.56, 0.43)
    group.add(blazer, redTie)
  }
}

export function buildPersonalityDuck(spec: DuckSpec): DuckRig {
  const group = new THREE.Group()
  if (spec.agentId) {
    group.userData = { agentId: spec.agentId }
  }

  const featherTex = createDuckFeatherTexture(spec.bodyColor)
  const bodyMat = new THREE.MeshStandardMaterial({
    map: featherTex,
    roughness: 0.55,
    metalness: 0.04,
  })
  const billMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.42 })
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.22 })
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.35 })

  // Two articulated orange legs with webbed feet
  const leftLeg = addLeg(billMat, -0.17)
  const rightLeg = addLeg(billMat, 0.17)
  group.add(leftLeg, rightLeg)

  // Plump rounded body
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.46, 18, 16), bodyMat)
  body.scale.set(1.02, 0.9, 1.12)
  body.position.y = 0.54
  body.castShadow = true
  body.receiveShadow = true
  if (spec.agentId) body.userData = { agentId: spec.agentId }
  group.add(body)

  // Cute tail tuft
  const tail = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.26, 8), bodyMat)
  tail.rotation.x = -1.1
  tail.position.set(0, 0.58, -0.52)
  group.add(tail)

  // Head group (for gentle head nods & personality props)
  const head = new THREE.Group()
  head.position.set(0, 1.06, 0.08)

  const headSphere = new THREE.Mesh(new THREE.SphereGeometry(0.37, 18, 16), bodyMat)
  headSphere.castShadow = true
  if (spec.agentId) headSphere.userData = { agentId: spec.agentId }
  head.add(headSphere)

  // Little head tuft feather
  const tuft = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.16, 6), bodyMat)
  tuft.position.set(0, 0.38, 0.02)
  tuft.rotation.z = -0.2
  head.add(tuft)

  // Rounded duck bill (upper + lower)
  const bill = new THREE.Mesh(new THREE.SphereGeometry(0.17, 14, 10), billMat)
  bill.scale.set(1.15, 0.48, 1.05)
  bill.position.set(0, -0.05, 0.36)
  bill.castShadow = true
  head.add(bill)

  addEyesAndExpression(head, spec.personality, darkMat, whiteMat)
  addPersonalityOutfit(group, head, spec.personality, darkMat, whiteMat)
  group.add(head)

  // Rounded flapping wings
  const wingGeo = new THREE.SphereGeometry(0.22, 12, 10)
  wingGeo.scale(0.48, 0.95, 1.45)
  const leftWing = new THREE.Mesh(wingGeo, bodyMat)
  leftWing.position.set(-0.47, 0.58, 0.02)
  leftWing.castShadow = true
  const rightWing = new THREE.Mesh(wingGeo, bodyMat)
  rightWing.position.set(0.47, 0.58, 0.02)
  rightWing.castShadow = true
  group.add(leftWing, rightWing)

  // Carried glowing memory packet
  const packetMesh = new THREE.Mesh(
    new THREE.BoxGeometry(0.28, 0.22, 0.08),
    new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xfacc15, emissiveIntensity: 0.7 }),
  )
  packetMesh.position.set(0.38, 0.72, 0.44)
  packetMesh.visible = false
  group.add(packetMesh)

  // Selection ring under duck
  const ringMesh = new THREE.Mesh(
    new THREE.RingGeometry(0.56, 0.74, 24),
    new THREE.MeshBasicMaterial({ color: 0x111827, side: THREE.DoubleSide }),
  )
  ringMesh.rotation.x = -Math.PI / 2
  ringMesh.position.y = 0.03
  ringMesh.visible = false
  group.add(ringMesh)

  if (spec.scale && spec.scale !== 1) {
    group.scale.setScalar(spec.scale)
  }

  return { group, head, leftWing, rightWing, leftLeg, rightLeg, packetMesh, ringMesh }
}

export function animateDuckWalk(rig: DuckRig, phase: number, isMoving: boolean, isWorking: boolean): void {
  const stride = isMoving ? Math.sin(phase * 1.4) * 0.52 : Math.sin(phase * 0.6) * 0.05
  rig.leftLeg.rotation.x = stride
  rig.rightLeg.rotation.x = -stride

  const flap = isWorking ? Math.sin(phase * 3.0) * 0.48 : isMoving ? Math.sin(phase * 1.4) * 0.14 : 0.04
  rig.leftWing.rotation.z = flap
  rig.rightWing.rotation.z = -flap

  rig.head.rotation.z = isMoving ? Math.sin(phase * 1.4) * 0.06 : Math.sin(phase * 0.5) * 0.03
}
