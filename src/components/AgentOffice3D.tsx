import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { stepWorld, VAULT_POS, WORLD_H, WORLD_W } from '../world/simulation'
import type { AgentId, OfficeWorld, WorldAgent } from '../world/types'

type SkyPreset = 'daylight' | 'sunset' | 'starlight'

const SKY_PRESETS: Record<
  SkyPreset,
  { label: string; bg: number; fog: number; sunColor: number; sunIntensity: number; ambColor: number; ambIntensity: number }
> = {
  daylight: {
    label: '☀️ Daylight',
    bg: 0xbfe6ff,
    fog: 0xbfe6ff,
    sunColor: 0xfff8e7,
    sunIntensity: 1.55,
    ambColor: 0xe0f2fe,
    ambIntensity: 0.9,
  },
  sunset: {
    label: '🌅 Golden Sunset',
    bg: 0xfdba74,
    fog: 0xfed7aa,
    sunColor: 0xff9f43,
    sunIntensity: 1.65,
    ambColor: 0xfde68a,
    ambIntensity: 0.72,
  },
  starlight: {
    label: '🌙 Starlight',
    bg: 0x131c36,
    fog: 0x131c36,
    sunColor: 0x93c5fd,
    sunIntensity: 0.75,
    ambColor: 0x3b82f6,
    ambIntensity: 0.55,
  },
}

const PRESET_ORDER: SkyPreset[] = ['daylight', 'sunset', 'starlight']

// Convert 2D logical simulation coords (960x560) to 3D world coords (-12..+12, -7..+7)
function to3D(x: number, y: number): { x: number; z: number } {
  return {
    x: (x - WORLD_W / 2) / 40,
    z: (y - WORLD_H / 2) / 40,
  }
}

function from3D(wx: number, wz: number): { x: number; y: number } {
  return {
    x: wx * 40 + WORLD_W / 2,
    y: wz * 40 + WORLD_H / 2,
  }
}

function build3DDuck(agent: WorldAgent): {
  group: THREE.Group
  leftWing: THREE.Mesh
  rightWing: THREE.Mesh
  packetMesh: THREE.Mesh
  ringMesh: THREE.Mesh
} {
  const group = new THREE.Group()
  group.userData = { agentId: agent.id }

  const bodyColor = new THREE.Color(agent.color)
  const bodyMat = new THREE.MeshStandardMaterial({ color: bodyColor, roughness: 0.45 })
  const billMat = new THREE.MeshStandardMaterial({ color: 0xfb923c, roughness: 0.4 })
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.3 })

  // Plump duck body
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.46, 16, 14), bodyMat)
  body.scale.set(1, 0.88, 1.18)
  body.position.y = 0.44
  body.castShadow = true
  body.userData = { agentId: agent.id }
  group.add(body)

  // Round head
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.36, 16, 14), bodyMat)
  head.position.set(0, 0.96, 0.14)
  head.castShadow = true
  head.userData = { agentId: agent.id }
  group.add(head)

  // Orange duck bill
  const bill = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.1, 0.24), billMat)
  bill.position.set(0, 0.91, 0.5)
  bill.castShadow = true
  group.add(bill)

  // Expressive eyes
  const eyeGeo = new THREE.SphereGeometry(0.055, 8, 8)
  const leftEye = new THREE.Mesh(eyeGeo, darkMat)
  leftEye.position.set(-0.14, 1.04, 0.44)
  const rightEye = new THREE.Mesh(eyeGeo, darkMat)
  rightEye.position.set(0.14, 1.04, 0.44)
  group.add(leftEye, rightEye)

  // Flapping wings
  const wingGeo = new THREE.BoxGeometry(0.14, 0.28, 0.44)
  const leftWing = new THREE.Mesh(wingGeo, bodyMat)
  leftWing.position.set(-0.48, 0.5, 0)
  leftWing.castShadow = true
  const rightWing = new THREE.Mesh(wingGeo, bodyMat)
  rightWing.position.set(0.48, 0.5, 0)
  rightWing.castShadow = true
  group.add(leftWing, rightWing)

  // Accessories
  if (agent.accessory === 'crown') {
    const crown = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.22, 0.18, 6),
      new THREE.MeshStandardMaterial({ color: 0xfde047, metalness: 0.35, roughness: 0.3 }),
    )
    crown.position.set(0, 1.36, 0.14)
    group.add(crown)
  } else if (agent.accessory === 'headphones') {
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.045, 8, 16, Math.PI), darkMat)
    band.position.set(0, 1.0, 0.14)
    group.add(band)
  } else if (agent.accessory === 'glasses' || agent.accessory === 'visor') {
    const visor = new THREE.Mesh(
      new THREE.BoxGeometry(0.46, 0.12, 0.08),
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.2 }),
    )
    visor.position.set(0, 1.04, 0.46)
    group.add(visor)
  }

  // Carried glowing memory packet
  const packetMesh = new THREE.Mesh(
    new THREE.BoxGeometry(0.28, 0.22, 0.08),
    new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xfacc15, emissiveIntensity: 0.6 }),
  )
  packetMesh.position.set(0.35, 0.65, 0.45)
  packetMesh.visible = false
  group.add(packetMesh)

  // Selection ring under duck
  const ringMesh = new THREE.Mesh(
    new THREE.RingGeometry(0.55, 0.72, 24),
    new THREE.MeshBasicMaterial({ color: 0x111827, side: THREE.DoubleSide }),
  )
  ringMesh.rotation.x = -Math.PI / 2
  ringMesh.position.y = 0.04
  ringMesh.visible = false
  group.add(ringMesh)

  return { group, leftWing, rightWing, packetMesh, ringMesh }
}

function build3DDog(): { group: THREE.Group; tail: THREE.Mesh } {
  const group = new THREE.Group()
  const fur = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.55 })
  const earMat = new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.6 })
  const collarMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.4 })
  const dark = new THREE.MeshStandardMaterial({ color: 0x111827 })

  const body = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.38, 0.82), fur)
  body.position.y = 0.34
  body.castShadow = true
  group.add(body)

  const head = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.38, 0.44), fur)
  head.position.set(0, 0.62, 0.42)
  head.castShadow = true
  group.add(head)

  const nose = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.1, 0.1), dark)
  nose.position.set(0, 0.58, 0.66)
  group.add(nose)

  const earL = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.24, 0.16), earMat)
  earL.position.set(-0.24, 0.58, 0.36)
  const earR = earL.clone()
  earR.position.x = 0.24
  group.add(earL, earR)

  const collar = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.1, 0.16), collarMat)
  collar.position.set(0, 0.46, 0.32)
  group.add(collar)

  const tail = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.34, 0.1), earMat)
  tail.position.set(0, 0.56, -0.44)
  tail.rotation.x = -0.5
  group.add(tail)

  return { group, tail }
}

function buildPineTree(x: number, z: number, scale = 1): THREE.Group {
  const tree = new THREE.Group()
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.14, 0.2, 0.7, 7),
    new THREE.MeshStandardMaterial({ color: 0x854d0e, roughness: 0.8 }),
  )
  trunk.position.y = 0.35
  trunk.castShadow = true
  tree.add(trunk)

  const foliageMat = new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.7 })
  const cone1 = new THREE.Mesh(new THREE.ConeGeometry(0.7, 1.1, 7), foliageMat)
  cone1.position.y = 1.1
  cone1.castShadow = true
  const cone2 = new THREE.Mesh(new THREE.ConeGeometry(0.5, 0.85, 7), foliageMat)
  cone2.position.y = 1.7
  cone2.castShadow = true
  tree.add(cone1, cone2)

  tree.position.set(x, 0, z)
  tree.scale.setScalar(scale)
  return tree
}

interface AgentOffice3DProps {
  worldRef: React.MutableRefObject<OfficeWorld>
  selectedAgentId: AgentId | null
  memoryCount: number
  onSelectAgent: (id: AgentId) => void
  onThrowBallAt: (x: number, y: number) => void
}

export function AgentOffice3D({
  worldRef,
  selectedAgentId,
  memoryCount,
  onSelectAgent,
  onThrowBallAt,
}: AgentOffice3DProps) {
  const mountRef = useRef<HTMLDivElement | null>(null)
  const [sky, setSky] = useState<SkyPreset>('daylight')
  const skyRef = useRef<SkyPreset>('daylight')
  const selectedRef = useRef<AgentId | null>(selectedAgentId)
  const onSelectRef = useRef(onSelectAgent)
  const onThrowRef = useRef(onThrowBallAt)

  useEffect(() => {
    skyRef.current = sky
  }, [sky])

  useEffect(() => {
    selectedRef.current = selectedAgentId
    onSelectRef.current = onSelectAgent
    onThrowRef.current = onThrowBallAt
  }, [selectedAgentId, onSelectAgent, onThrowBallAt])

  // Press T to cycle Daylight / Golden Sunset / Starlight
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return
      if (e.key.toLowerCase() === 't') {
        setSky((prev) => PRESET_ORDER[(PRESET_ORDER.indexOf(prev) + 1) % PRESET_ORDER.length])
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  useEffect(() => {
    const container = mountRef.current
    if (!container) return

    const scene = new THREE.Scene()
    scene.background = new THREE.Color(SKY_PRESETS.daylight.bg)
    scene.fog = new THREE.Fog(SKY_PRESETS.daylight.fog, 28, 62)

    const camera = new THREE.PerspectiveCamera(42, container.clientWidth / container.clientHeight, 0.1, 120)
    camera.position.set(0, 15.5, 16.5)

    const renderer = new THREE.WebGLRenderer({ antialias: true })
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
    renderer.setSize(container.clientWidth, container.clientHeight)
    renderer.shadowMap.enabled = true
    renderer.shadowMap.type = THREE.PCFShadowMap
    container.appendChild(renderer.domElement)

    const controls = new OrbitControls(camera, renderer.domElement)
    controls.enableDamping = true
    controls.dampingFactor = 0.08
    controls.maxPolarAngle = Math.PI / 2.2
    controls.minDistance = 8
    controls.maxDistance = 30
    controls.target.set(0, 0.5, 0.5)

    // Lighting
    const ambient = new THREE.AmbientLight(0xe0f2fe, 0.9)
    scene.add(ambient)

    const sun = new THREE.DirectionalLight(0xfff8e7, 1.55)
    sun.position.set(12, 22, 10)
    sun.castShadow = true
    sun.shadow.mapSize.set(1024, 1024)
    sun.shadow.camera.left = -16
    sun.shadow.camera.right = 16
    sun.shadow.camera.top = 12
    sun.shadow.camera.bottom = -12
    scene.add(sun)

    // 1. Floating Island Base + Warm Honey Wood Office Floor
    const islandRock = new THREE.Mesh(
      new THREE.CylinderGeometry(16, 12, 2.2, 8),
      new THREE.MeshStandardMaterial({ color: 0x78716c, roughness: 0.9 }),
    )
    islandRock.position.set(0, -1.2, 0)
    scene.add(islandRock)

    const woodFloor = new THREE.Mesh(
      new THREE.BoxGeometry(24, 0.25, 11),
      new THREE.MeshStandardMaterial({ color: 0xf2d3a2, roughness: 0.7 }),
    )
    woodFloor.position.set(0, -0.05, -1.5)
    woodFloor.receiveShadow = true
    scene.add(woodFloor)

    // Back cozy wall
    const backWall = new THREE.Mesh(
      new THREE.BoxGeometry(24, 2.6, 0.35),
      new THREE.MeshStandardMaterial({ color: 0xfff9ee, roughness: 0.8 }),
    )
    backWall.position.set(0, 1.25, -6.9)
    backWall.receiveShadow = true
    scene.add(backWall)

    // 2. Courtyard Grass Lawn (Clickable for Dog Fetch!)
    const lawn = new THREE.Mesh(
      new THREE.BoxGeometry(24, 0.25, 3.6),
      new THREE.MeshStandardMaterial({ color: 0x86d378, roughness: 0.85 }),
    )
    lawn.position.set(0, -0.04, 5.7)
    lawn.receiveShadow = true
    lawn.userData = { isLawn: true }
    scene.add(lawn)

    // Low-poly pine trees framing the cozy island
    scene.add(buildPineTree(-10.8, 6.2, 1.05))
    scene.add(buildPineTree(10.8, 6.1, 0.95))
    scene.add(buildPineTree(-11.2, -5.6, 0.85))
    scene.add(buildPineTree(11.2, -5.6, 0.9))

    // 3. Top-Left Lounge Sofa + Top-Right Espresso Counter
    const sofa = new THREE.Mesh(
      new THREE.BoxGeometry(3.2, 0.85, 1.2),
      new THREE.MeshStandardMaterial({ color: 0xfb7185, roughness: 0.6 }),
    )
    sofa.position.set(-8.6, 0.45, -4.6)
    sofa.castShadow = true
    scene.add(sofa)

    const espressoBar = new THREE.Mesh(
      new THREE.BoxGeometry(4.2, 1.0, 1.1),
      new THREE.MeshStandardMaterial({ color: 0xc88c55, roughness: 0.65 }),
    )
    espressoBar.position.set(8.2, 0.5, -5.0)
    espressoBar.castShadow = true
    scene.add(espressoBar)

    // 4. Glass Meeting Room + Rotating Glowing 3D Shared Memory Vault Crystal
    const glassMat = new THREE.MeshStandardMaterial({
      color: 0xe0f2fe,
      transparent: true,
      opacity: 0.28,
      roughness: 0.1,
    })
    const glassBox = new THREE.Mesh(new THREE.BoxGeometry(7.8, 2.0, 3.6), glassMat)
    glassBox.position.set(0, 1.0, -4.2)
    scene.add(glassBox)

    const vaultPos3 = to3D(VAULT_POS.x, VAULT_POS.y)
    const vaultCrystal = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.78, 0),
      new THREE.MeshStandardMaterial({
        color: 0xfde047,
        emissive: 0xf59e0b,
        emissiveIntensity: 0.55,
        roughness: 0.2,
        metalness: 0.3,
      }),
    )
    vaultCrystal.position.set(vaultPos3.x, 1.45, vaultPos3.z)
    vaultCrystal.castShadow = true
    scene.add(vaultCrystal)

    const vaultLight = new THREE.PointLight(0xfde047, 1.5, 9)
    vaultLight.position.set(vaultPos3.x, 2.0, vaultPos3.z)
    scene.add(vaultLight)

    // 5. 6 Actual Detailed Separate 3D Desk Setups (tabletop, 4 legs, chair, monitor+stand, keyboard, lamp, mug, divider)
    const monitorMats: Record<AgentId, THREE.MeshStandardMaterial> = {} as Record<AgentId, THREE.MeshStandardMaterial>
    const deskWood = new THREE.MeshStandardMaterial({ color: 0xd9a166, roughness: 0.65 })
    const legMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.5 })
    const chairMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.6 })
    const kbMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5 })
    const lampShadeMat = new THREE.MeshStandardMaterial({ color: 0xfde047, emissive: 0xfacc15, emissiveIntensity: 0.45 })
    const dividerMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.7 })

    for (const agent of Object.values(worldRef.current.agents)) {
      const p = to3D(agent.desk.x, agent.desk.y)
      const deskGroup = new THREE.Group()
      deskGroup.position.set(p.x, 0, p.z - 0.65)

      // Tabletop
      const top = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.12, 1.1), deskWood)
      top.position.y = 0.72
      top.castShadow = true
      top.receiveShadow = true
      deskGroup.add(top)

      // 4 Desk Legs
      for (const [lx, lz] of [
        [-1.0, -0.42],
        [1.0, -0.42],
        [-1.0, 0.42],
        [1.0, 0.42],
      ]) {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.7, 0.1), legMat)
        leg.position.set(lx, 0.35, lz)
        leg.castShadow = true
        deskGroup.add(leg)
      }

      // Low privacy divider panel behind desk
      const divider = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.55, 0.08), dividerMat)
      divider.position.set(0, 1.0, -0.52)
      deskGroup.add(divider)

      // Monitor Stand + Glowing Widescreen Monitor
      const stand = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.22, 0.14), legMat)
      stand.position.set(0, 0.88, -0.22)
      deskGroup.add(stand)

      const monMat = new THREE.MeshStandardMaterial({
        color: 0xf1f5f9,
        emissive: 0x10b981,
        emissiveIntensity: 0.12,
      })
      monitorMats[agent.id] = monMat
      const monitor = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.62, 0.08), monMat)
      monitor.position.set(0, 1.18, -0.22)
      monitor.castShadow = true
      deskGroup.add(monitor)

      // Keyboard
      const kb = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.04, 0.24), kbMat)
      kb.position.set(0, 0.8, 0.16)
      deskGroup.add(kb)

      // Desk Lamp
      const lampPost = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 0.38, 6), legMat)
      lampPost.position.set(0.84, 0.96, -0.24)
      const lampShade = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.18, 8), lampShadeMat)
      lampShade.position.set(0.84, 1.18, -0.24)
      deskGroup.add(lampPost, lampShade)

      // Coffee Mug
      const mug = new THREE.Mesh(
        new THREE.CylinderGeometry(0.07, 0.06, 0.14, 8),
        new THREE.MeshStandardMaterial({ color: 0xffffff }),
      )
      mug.position.set(-0.78, 0.85, 0.18)
      deskGroup.add(mug)

      // Ergonomic Office Chair behind desk
      const seat = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.1, 0.62), chairMat)
      seat.position.set(0, 0.44, 0.88)
      const backrest = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.56, 0.1), chairMat)
      backrest.position.set(0, 0.74, 1.16)
      const chairStem = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.42, 6), legMat)
      chairStem.position.set(0, 0.21, 0.88)
      deskGroup.add(seat, backrest, chairStem)

      scene.add(deskGroup)
    }

    // 6. 6 3D Duck Agent Meshes
    const duckMeshes = {} as Record<AgentId, ReturnType<typeof build3DDuck>>
    for (const agent of Object.values(worldRef.current.agents)) {
      const built = build3DDuck(agent)
      const p = to3D(agent.x, agent.y)
      built.group.position.set(p.x, 0.08, p.z)
      scene.add(built.group)
      duckMeshes[agent.id] = built
    }

    // 7. 3D Biscuit the Dog + Bouncing 3D Tennis Ball
    const dog3D = build3DDog()
    scene.add(dog3D.group)

    const ball3D = new THREE.Mesh(
      new THREE.SphereGeometry(0.2, 12, 12),
      new THREE.MeshStandardMaterial({ color: 0xd9f99d, emissive: 0xa3e635, emissiveIntensity: 0.35 }),
    )
    ball3D.castShadow = true
    ball3D.visible = false
    scene.add(ball3D)

    // Pool of flying 3D memory packet cubes
    const packetGroup = new THREE.Group()
    scene.add(packetGroup)

    // Raycasting for Click Duck / Click Lawn Fetch
    const raycaster = new THREE.Raycaster()
    const pointer = new THREE.Vector2()
    let downX = 0
    let downY = 0

    function onPointerDown(e: PointerEvent) {
      downX = e.clientX
      downY = e.clientY
    }

    function onPointerUp(e: PointerEvent) {
      if (Math.hypot(e.clientX - downX, e.clientY - downY) > 6) return
      const rect = renderer.domElement.getBoundingClientRect()
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1
      raycaster.setFromCamera(pointer, camera)

      const duckGroups = Object.values(duckMeshes).map((d) => d.group)
      const duckHits = raycaster.intersectObjects(duckGroups, true)
      if (duckHits.length > 0) {
        let obj: THREE.Object3D | null = duckHits[0].object
        while (obj && !obj.userData.agentId) obj = obj.parent
        if (obj?.userData.agentId) {
          onSelectRef.current(obj.userData.agentId as AgentId)
          return
        }
      }

      const lawnHits = raycaster.intersectObject(lawn)
      if (lawnHits.length > 0) {
        const pt = lawnHits[0].point
        const simPt = from3D(pt.x, pt.z)
        onThrowRef.current(simPt.x, simPt.y)
      }
    }

    renderer.domElement.addEventListener('pointerdown', onPointerDown)
    renderer.domElement.addEventListener('pointerup', onPointerUp)

    const resizeObserver = new ResizeObserver(() => {
      if (!container) return
      const w = container.clientWidth
      const h = container.clientHeight
      if (w > 0 && h > 0) {
        camera.aspect = w / h
        camera.updateProjectionMatrix()
        renderer.setSize(w, h)
      }
    })
    resizeObserver.observe(container)

    let rafId = 0
    let lastTime = performance.now()
    let appliedSky: SkyPreset = 'daylight'

    function animate(now: number) {
      const dt = (now - lastTime) / 1000
      lastTime = now
      const world = worldRef.current
      stepWorld(world, dt)

      // Apply sky lighting preset if toggled
      if (appliedSky !== skyRef.current) {
        appliedSky = skyRef.current
        const p = SKY_PRESETS[appliedSky]
        scene.background = new THREE.Color(p.bg)
        scene.fog = new THREE.Fog(p.fog, 28, 62)
        sun.color.setHex(p.sunColor)
        sun.intensity = p.sunIntensity
        ambient.color.setHex(p.ambColor)
        ambient.intensity = p.ambIntensity
      }

      // Spin glowing Shared Memory Vault crystal
      vaultCrystal.rotation.y += dt * (1.2 + world.vaultPulse * 4)
      vaultCrystal.position.y = 1.45 + Math.sin(world.elapsed * 2.6) * 0.14
      vaultLight.intensity = 1.4 + world.vaultPulse * 2.2

      // Sync 6 3D Ducks
      for (const agent of Object.values(world.agents)) {
        const d = duckMeshes[agent.id]
        const p = to3D(agent.x, agent.y)
        const hop = Math.abs(Math.sin(agent.bobPhase)) * (agent.status === 'working' || agent.status === 'wandering' ? 0.14 : 0.03)
        d.group.position.set(p.x, 0.08 + hop, p.z)
        const targetYaw = agent.facing === 1 ? Math.PI / 4 : -Math.PI / 4
        d.group.rotation.y += (targetYaw - d.group.rotation.y) * 0.14

        const flap = agent.status === 'working' ? Math.sin(world.elapsed * 16) * 0.45 : 0
        d.leftWing.rotation.z = flap
        d.rightWing.rotation.z = -flap
        d.packetMesh.visible = agent.carryingPacket
        d.ringMesh.visible = selectedRef.current === agent.id

        monitorMats[agent.id].emissiveIntensity = agent.status === 'working' ? 0.95 : 0.1
      }

      // Sync 3D Biscuit the Dog + Tennis Ball
      const dogPos = to3D(world.dog.x, world.dog.y)
      const dogHop = Math.abs(Math.sin(world.dog.bobPhase)) * (world.dog.state === 'chasing' || world.dog.state === 'returning' ? 0.25 : 0.04)
      dog3D.group.position.set(dogPos.x, 0.1 + dogHop, dogPos.z)
      dog3D.group.rotation.y = world.dog.facing === 1 ? Math.PI / 2 : -Math.PI / 2
      dog3D.tail.rotation.z = Math.sin(world.elapsed * 16) * 0.45

      ball3D.visible = world.ball.active
      if (world.ball.active) {
        const bp = to3D(world.ball.x, world.ball.y)
        const arcH = world.ball.heldByDog ? 0.65 : 0.24 + Math.sin(world.ball.flight * Math.PI) * 2.2
        ball3D.position.set(bp.x, arcH, bp.z)
      }

      // Sync flying 3D memory packets
      while (packetGroup.children.length > world.packets.length) {
        packetGroup.remove(packetGroup.children[packetGroup.children.length - 1])
      }
      while (packetGroup.children.length < world.packets.length) {
        const m = new THREE.Mesh(
          new THREE.BoxGeometry(0.32, 0.24, 0.32),
          new THREE.MeshStandardMaterial({ color: 0xfde047, emissive: 0xf59e0b, emissiveIntensity: 0.7 }),
        )
        packetGroup.add(m)
      }
      world.packets.forEach((pkt, i) => {
        const mesh = packetGroup.children[i] as THREE.Mesh
        const from3 = to3D(pkt.from.x, pkt.from.y)
        const to3 = to3D(pkt.to.x, pkt.to.y)
        const t = pkt.progress
        mesh.position.set(
          from3.x + (to3.x - from3.x) * t,
          1.1 + Math.sin(t * Math.PI) * 2.2,
          from3.z + (to3.z - from3.z) * t,
        )
        mesh.rotation.y += dt * 4
      })

      controls.update()
      renderer.render(scene, camera)
      rafId = window.requestAnimationFrame(animate)
    }

    rafId = window.requestAnimationFrame(animate)

    return () => {
      window.cancelAnimationFrame(rafId)
      resizeObserver.disconnect()
      renderer.domElement.removeEventListener('pointerdown', onPointerDown)
      renderer.domElement.removeEventListener('pointerup', onPointerUp)
      controls.dispose()
      renderer.dispose()
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement)
      }
    }
  }, [worldRef])

  function cycleSky() {
    setSky((prev) => PRESET_ORDER[(PRESET_ORDER.indexOf(prev) + 1) % PRESET_ORDER.length])
  }

  return (
    <div className="canvas-frame world-3d-frame">
      <div className="world-3d-hud">
        <span className="hud-badge">3D OFFICE · VAULT ({memoryCount})</span>
        <button type="button" className="hud-sky-btn" onClick={cycleSky}>
          {SKY_PRESETS[sky].label} (T)
        </button>
      </div>
      <div ref={mountRef} className="world-3d-mount" aria-label="3D Three.js ProDucktive Duck Agent Office" />
      <div className="world-3d-foot">Drag to orbit · Scroll to zoom · Click a 3D Duck to inspect · Click grass to play fetch</div>
    </div>
  )
}
