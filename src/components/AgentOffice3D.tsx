import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import {
  AGENT_PERSONALITY_MAP,
  animateDuckWalk,
  buildPersonalityDuck,
  type DuckRig,
} from '../world/duckBuilder'
import { stepWorld, VAULT_POS, WORLD_H, WORLD_W } from '../world/simulation'
import {
  createFabricRugTexture,
  createGrassTexture,
  createLogoRugTexture,
  createNeonSignTexture,
  createScreenTexture,
  createStoneTileTexture,
  createWallPlasterTexture,
  createWhiteboardTexture,
  createWoodPlankTexture,
  createZoneSignSprite,
} from '../world/textures'
import type { AgentId, OfficeWorld } from '../world/types'

interface SkyKeyframe {
  label: string
  bg: number
  fog: number
  sunColor: number
  sunIntensity: number
  ambColor: number
  ambIntensity: number
  sunPos: [number, number, number]
}

const PORTION_SECONDS = 300 // 5 minutes per portion (25 min full cycle)

const SKY_CYCLE: SkyKeyframe[] = [
  {
    label: '🌅 Morning',
    bg: 0xdbeafe,
    fog: 0xe0f2fe,
    sunColor: 0xffd7a8,
    sunIntensity: 1.25,
    ambColor: 0xe0f2fe,
    ambIntensity: 0.82,
    sunPos: [20, 14, 10],
  },
  {
    label: '☀️ Day',
    bg: 0xbfe6ff,
    fog: 0xbfe6ff,
    sunColor: 0xfff8e7,
    sunIntensity: 1.65,
    ambColor: 0xe0f2fe,
    ambIntensity: 0.95,
    sunPos: [8, 30, 12],
  },
  {
    label: '🌤️ Afternoon',
    bg: 0xcbe7ff,
    fog: 0xfef3c7,
    sunColor: 0xffe0a3,
    sunIntensity: 1.55,
    ambColor: 0xfef3c7,
    ambIntensity: 0.88,
    sunPos: [-12, 22, 14],
  },
  {
    label: '🌇 Evening',
    bg: 0xfdba74,
    fog: 0xfed7aa,
    sunColor: 0xff8a3d,
    sunIntensity: 1.45,
    ambColor: 0xfde68a,
    ambIntensity: 0.72,
    sunPos: [-24, 10, 10],
  },
  {
    label: '🌙 Night',
    bg: 0x0f172a,
    fog: 0x131c36,
    sunColor: 0x93c5fd,
    sunIntensity: 0.65,
    ambColor: 0x3b82f6,
    ambIntensity: 0.52,
    sunPos: [-10, 24, -12],
  },
]

const TOTAL_CYCLE_SECONDS = PORTION_SECONDS * SKY_CYCLE.length

interface OfficeZone {
  id: string
  name: string
  subtitle: string
  x: number
  z: number
  spawnX: number
  spawnZ: number
  spawnYaw: number
  radius: number
  color: string
}

const OFFICE_ZONES: OfficeZone[] = [
  { id: 'reception', name: 'Reception & Lobby', subtitle: 'Central producktive. Rug & Lounge', x: 0, z: 2.2, spawnX: 0, spawnZ: 5.2, spawnYaw: 0, radius: 5.2, color: '#fde047' },
  { id: 'meeting', name: 'Meeting Room', subtitle: 'Shared Memory Vault Crystal', x: 0, z: -6.4, spawnX: 0, spawnZ: -3.2, spawnYaw: 0, radius: 5.4, color: '#fef08a' },
  { id: 'devlab', name: 'Dev Lab', subtitle: 'CodeDuck · Listener & Auto-Learn', x: -12.3, z: -2.0, spawnX: -9.8, spawnZ: 0.4, spawnYaw: 0.7, radius: 5.0, color: '#d8b4fe' },
  { id: 'research', name: 'Research & Planning', subtitle: 'ThinkerDuck · Systems Architect', x: -6.8, z: -2.0, spawnX: -6.8, spawnZ: 1.8, spawnYaw: 0.1, radius: 4.2, color: '#93c5fd' },
  { id: 'manager', name: "Manager's Cabin", subtitle: 'ChillDuck · Builder & Strategist', x: -9.8, z: 3.4, spawnX: -6.8, spawnZ: 4.5, spawnYaw: 1.0, radius: 4.5, color: '#86efac' },
  { id: 'breakroom', name: 'Break Room & Espresso', subtitle: 'Coffee Bar, Beanbag & Water Cooler', x: 12.2, z: -6.4, spawnX: 10.2, spawnZ: -3.6, spawnYaw: -0.5, radius: 5.0, color: '#fdba74' },
  { id: 'creative', name: 'Creative Studio', subtitle: 'DreamerDuck & Critic · Design & QA', x: 9.6, z: -0.5, spawnX: 6.4, spawnZ: 0.6, spawnYaw: -1.0, radius: 5.0, color: '#fda4af' },
  { id: 'operations', name: 'Operations Suite', subtitle: 'LeaderDuck · Council Judge HQ', x: 9.6, z: 3.4, spawnX: 6.5, spawnZ: 4.4, spawnYaw: -1.1, radius: 4.5, color: '#fde68a' },
  { id: 'courtyard', name: 'Courtyard Lawn', subtitle: 'Play Fetch with Biscuit the Corgi!', x: 0, z: 9.2, spawnX: 0, spawnZ: 7.4, spawnYaw: Math.PI, radius: 7.5, color: '#86efac' },
]

// Expanded 3D office mapping: 960x560 simulation -> 34.3 x 21.5 3D units
function to3D(x: number, y: number): { x: number; z: number } {
  return {
    x: (x - WORLD_W / 2) / 28,
    z: (y - WORLD_H / 2) / 26,
  }
}

function from3D(wx: number, wz: number): { x: number; y: number } {
  return {
    x: wx * 28 + WORLD_W / 2,
    y: wz * 26 + WORLD_H / 2,
  }
}

function detectZone(x: number, z: number): OfficeZone {
  let best = OFFICE_ZONES[0]
  let bestDist = Infinity
  for (const zone of OFFICE_ZONES) {
    const d = Math.hypot(x - zone.x, z - zone.z)
    if (d < bestDist) {
      bestDist = d
      best = zone
    }
  }
  return best
}

function build3DCorgi(): { group: THREE.Group; tail: THREE.Mesh; legs: THREE.Mesh[] } {
  const group = new THREE.Group()
  const fur = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.58 })
  const cream = new THREE.MeshStandardMaterial({ color: 0xfffbeb, roughness: 0.65 })
  const earMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.6 })
  const collarMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.4 })
  const dark = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.25 })

  const body = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.42, 0.92), fur)
  body.position.y = 0.44
  body.castShadow = true
  group.add(body)

  const belly = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.22, 0.86), cream)
  belly.position.set(0, 0.32, 0.02)
  group.add(belly)

  const head = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.42, 0.48), fur)
  head.position.set(0, 0.72, 0.46)
  head.castShadow = true
  group.add(head)

  const snout = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.16, 0.2), cream)
  snout.position.set(0, 0.63, 0.72)
  group.add(snout)

  const nose = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.08, 0.08), dark)
  nose.position.set(0, 0.68, 0.82)
  group.add(nose)

  // Corgi eyes
  const eyeGeo = new THREE.SphereGeometry(0.045, 8, 8)
  const eyeL = new THREE.Mesh(eyeGeo, dark)
  eyeL.position.set(-0.14, 0.78, 0.7)
  const eyeR = eyeL.clone()
  eyeR.position.x = 0.14
  group.add(eyeL, eyeR)

  // Pointy Corgi ears
  const earGeo = new THREE.ConeGeometry(0.11, 0.26, 4)
  const earL = new THREE.Mesh(earGeo, earMat)
  earL.position.set(-0.17, 1.0, 0.42)
  earL.rotation.z = 0.18
  const earR = new THREE.Mesh(earGeo, earMat)
  earR.position.set(0.17, 1.0, 0.42)
  earR.rotation.z = -0.18
  group.add(earL, earR)

  const collar = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.1, 0.16), collarMat)
  collar.position.set(0, 0.56, 0.34)
  group.add(collar)

  const tail = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.32, 0.12), cream)
  tail.position.set(0, 0.64, -0.48)
  tail.rotation.x = -0.55
  group.add(tail)

  // 4 animated Corgi paws/legs
  const legGeo = new THREE.BoxGeometry(0.14, 0.26, 0.14)
  const legPositions: Array<[number, number]> = [
    [-0.18, 0.3],
    [0.18, 0.3],
    [-0.18, -0.3],
    [0.18, -0.3],
  ]
  const legs = legPositions.map(([lx, lz]) => {
    const leg = new THREE.Mesh(legGeo, cream)
    leg.position.set(lx, 0.14, lz)
    leg.castShadow = true
    group.add(leg)
    return leg
  })

  return { group, tail, legs }
}

function buildPineTree(x: number, z: number, scale = 1): THREE.Group {
  const tree = new THREE.Group()
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.16, 0.24, 0.85, 7),
    new THREE.MeshStandardMaterial({ color: 0x7c4a1e, roughness: 0.85 }),
  )
  trunk.position.y = 0.42
  trunk.castShadow = true
  tree.add(trunk)

  const foliageMat = new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.72 })
  const darkFoliage = new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.75 })
  const cone1 = new THREE.Mesh(new THREE.ConeGeometry(0.88, 1.3, 7), darkFoliage)
  cone1.position.y = 1.25
  cone1.castShadow = true
  const cone2 = new THREE.Mesh(new THREE.ConeGeometry(0.66, 1.05, 7), foliageMat)
  cone2.position.y = 1.95
  cone2.castShadow = true
  const cone3 = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.8, 7), foliageMat)
  cone3.position.y = 2.55
  cone3.castShadow = true
  tree.add(cone1, cone2, cone3)

  tree.position.set(x, 0, z)
  tree.scale.setScalar(scale)
  return tree
}

function buildPottedPlant(x: number, z: number, scale = 1): THREE.Group {
  const g = new THREE.Group()
  const pot = new THREE.Mesh(
    new THREE.CylinderGeometry(0.32, 0.22, 0.48, 10),
    new THREE.MeshStandardMaterial({ color: 0xc26d43, roughness: 0.75 }),
  )
  pot.position.y = 0.24
  pot.castShadow = true
  g.add(pot)

  const leafMat = new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.65 })
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2
    const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.72, 6), leafMat)
    leaf.position.set(Math.cos(a) * 0.16, 0.72, Math.sin(a) * 0.16)
    leaf.rotation.z = Math.cos(a) * 0.38
    leaf.rotation.x = Math.sin(a) * 0.38
    leaf.castShadow = true
    g.add(leaf)
  }
  g.position.set(x, 0, z)
  g.scale.setScalar(scale)
  return g
}

function buildBookshelf(x: number, z: number, rotY = 0): THREE.Group {
  const g = new THREE.Group()
  const wood = new THREE.MeshStandardMaterial({ color: 0x925e34, roughness: 0.7 })
  const frame = new THREE.Mesh(new THREE.BoxGeometry(2.1, 2.3, 0.52), wood)
  frame.position.y = 1.15
  frame.castShadow = true
  g.add(frame)

  const bookColors = [0xef4444, 0x3b82f6, 0xfacc15, 0x10b981, 0xa855f7, 0xf97316]
  for (let row = 0; row < 3; row++) {
    for (let b = 0; b < 6; b++) {
      const book = new THREE.Mesh(
        new THREE.BoxGeometry(0.24, 0.42, 0.38),
        new THREE.MeshStandardMaterial({ color: bookColors[(row * 3 + b) % bookColors.length], roughness: 0.6 }),
      )
      book.position.set(-0.75 + b * 0.3, 0.55 + row * 0.62, 0.12)
      g.add(book)
    }
  }
  g.position.set(x, 0, z)
  g.rotation.y = rotY
  return g
}

function buildWaterCooler(x: number, z: number): THREE.Group {
  const g = new THREE.Group()
  const base = new THREE.Mesh(
    new THREE.BoxGeometry(0.6, 1.05, 0.6),
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4 }),
  )
  base.position.y = 0.52
  base.castShadow = true
  const jug = new THREE.Mesh(
    new THREE.CylinderGeometry(0.24, 0.24, 0.62, 12),
    new THREE.MeshStandardMaterial({ color: 0x60a5fa, transparent: true, opacity: 0.72, roughness: 0.15 }),
  )
  jug.position.y = 1.36
  g.add(base, jug)
  g.position.set(x, 0, z)
  return g
}

function buildYellowScooter(x: number, z: number): THREE.Group {
  const g = new THREE.Group()
  const yellow = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.35 })
  const dark = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.6 })
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.45, 1.35), yellow)
  body.position.set(0, 0.45, 0)
  body.castShadow = true
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.78, 8), yellow)
  stem.position.set(0, 0.85, 0.5)
  const wheelGeo = new THREE.CylinderGeometry(0.22, 0.22, 0.16, 12)
  const w1 = new THREE.Mesh(wheelGeo, dark)
  w1.rotation.z = Math.PI / 2
  w1.position.set(0, 0.22, 0.48)
  const w2 = w1.clone()
  w2.position.z = -0.48
  g.add(body, stem, w1, w2)
  g.position.set(x, 0, z)
  g.rotation.y = -0.6
  return g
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
  const [skyIndex, setSkyIndex] = useState(1) // Starts at Day (index 1)
  const [walkMode, setWalkMode] = useState(false)
  const [currentZone, setCurrentZone] = useState<OfficeZone>(OFFICE_ZONES[0])

  const skyTimeRef = useRef(PORTION_SECONDS) // Start at Day, auto-advances 5 min/portion
  const walkModeRef = useRef(false)
  const walkPoseRef = useRef({ x: 0, y: 2.35, z: 5.2, yaw: 0, pitch: -0.06, bobPhase: 0 })
  const keysRef = useRef<Record<string, boolean>>({})
  const selectedRef = useRef<AgentId | null>(selectedAgentId)
  const onSelectRef = useRef(onSelectAgent)
  const onThrowRef = useRef(onThrowBallAt)

  function advanceSkyPhase() {
    const nextIdx = (Math.floor(skyTimeRef.current / PORTION_SECONDS) + 1) % SKY_CYCLE.length
    skyTimeRef.current = nextIdx * PORTION_SECONDS
    setSkyIndex(nextIdx)
  }

  useEffect(() => {
    walkModeRef.current = walkMode
  }, [walkMode])

  useEffect(() => {
    selectedRef.current = selectedAgentId
    onSelectRef.current = onSelectAgent
    onThrowRef.current = onThrowBallAt
  }, [selectedAgentId, onSelectAgent, onThrowBallAt])

  // Keyboard listeners: T for sky, WASD / Arrows / Q / E for Walk Into Office mode
  useEffect(() => {
    function isTypingTarget(target: EventTarget | null): boolean {
      return target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement
    }

    function onKeyDown(e: KeyboardEvent) {
      if (isTypingTarget(e.target)) return
      const k = e.key.toLowerCase()
      if (k === 't') {
        advanceSkyPhase()
        return
      }
      if (k === 'escape' && walkModeRef.current) {
        setWalkMode(false)
        return
      }
      keysRef.current[k] = true
    }

    function onKeyUp(e: KeyboardEvent) {
      keysRef.current[e.key.toLowerCase()] = false
    }

    function onBlur() {
      keysRef.current = {}
    }

    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('keyup', onKeyUp)
    window.addEventListener('blur', onBlur)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('keyup', onKeyUp)
      window.removeEventListener('blur', onBlur)
    }
  }, [])

  useEffect(() => {
    const container = mountRef.current
    if (!container) return

    const scene = new THREE.Scene()
    scene.background = new THREE.Color(SKY_CYCLE[1].bg)
    scene.fog = new THREE.Fog(SKY_CYCLE[1].fog, 36, 86)

    const camera = new THREE.PerspectiveCamera(46, container.clientWidth / container.clientHeight, 0.1, 150)
    camera.position.set(0, 21.5, 23.5)

    const renderer = new THREE.WebGLRenderer({ antialias: true })
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
    renderer.setSize(container.clientWidth, container.clientHeight)
    renderer.toneMapping = THREE.ACESFilmicToneMapping
    renderer.toneMappingExposure = 1.05
    renderer.shadowMap.enabled = true
    renderer.shadowMap.type = THREE.PCFShadowMap
    container.appendChild(renderer.domElement)

    const controls = new OrbitControls(camera, renderer.domElement)
    controls.enableDamping = true
    controls.dampingFactor = 0.08
    controls.maxPolarAngle = Math.PI / 2.15
    controls.minDistance = 8
    controls.maxDistance = 44
    controls.target.set(0, 0.6, 0.5)

    // Balanced Key-Fill-Rim lighting
    const hemi = new THREE.HemisphereLight(0xe0f2fe, 0xc89b6e, 0.9)
    scene.add(hemi)

    const sun = new THREE.DirectionalLight(0xfff8e7, 1.6)
    sun.position.set(16, 28, 14)
    sun.castShadow = true
    sun.shadow.mapSize.set(2048, 2048)
    sun.shadow.camera.left = -24
    sun.shadow.camera.right = 24
    sun.shadow.camera.top = 18
    sun.shadow.camera.bottom = -18
    scene.add(sun)

    // Procedural Textures
    const woodTex = createWoodPlankTexture(14, 8)
    const grassTex = createGrassTexture(14, 4)
    const wallTex = createWallPlasterTexture(10, 1)
    const stoneTex = createStoneTileTexture(3, 3)
    const logoRugTex = createLogoRugTexture()
    const devRugTex = createFabricRugTexture('#312e81', '#818cf8')
    const bossRugTex = createFabricRugTexture('#78350f', '#fbbf24')
    const chillRugTex = createFabricRugTexture('#7f1d1d', '#f87171')
    const researchRugTex = createFabricRugTexture('#1e3a5f', '#60a5fa')
    const wbGoalsTex = createWhiteboardTexture('Goals:', ['Ship 3D HQ', 'Shared Memory Vault', 'Be Awesome!'])
    const wbResearchTex = createWhiteboardTexture('Research & Plan:', ['Agent Council', 'Vector Search', 'WASD Tour'])
    const neonTex = createNeonSignTexture(['Code.', 'Build.', 'Repeat.'])

    // 1. Expanded Floating Island Rock + Textured Honey Wood Office Floor (36 x 17.5)
    const islandRock = new THREE.Mesh(
      new THREE.CylinderGeometry(24.5, 18.5, 2.8, 10),
      new THREE.MeshStandardMaterial({ color: 0x78716c, roughness: 0.92 }),
    )
    islandRock.position.set(0, -1.55, 0.8)
    scene.add(islandRock)

    const woodFloor = new THREE.Mesh(
      new THREE.BoxGeometry(36, 0.3, 17.4),
      new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.72, metalness: 0.04 }),
    )
    woodFloor.position.set(0, -0.08, -2.5)
    woodFloor.receiveShadow = true
    scene.add(woodFloor)

    // Outer Architectural Walls (Back, Left, Right, and Front Wall with Wide Entrance Opening)
    const wallMat = new THREE.MeshStandardMaterial({ map: wallTex, roughness: 0.82 })
    const backWall = new THREE.Mesh(new THREE.BoxGeometry(36, 3.8, 0.45), wallMat)
    backWall.position.set(0, 1.85, -11.1)
    backWall.receiveShadow = true
    scene.add(backWall)

    const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.45, 3.4, 17.4), wallMat)
    leftWall.position.set(-17.85, 1.65, -2.5)
    leftWall.receiveShadow = true
    scene.add(leftWall)

    const rightWall = new THREE.Mesh(new THREE.BoxGeometry(0.45, 3.4, 17.4), wallMat)
    rightWall.position.set(17.85, 1.65, -2.5)
    rightWall.receiveShadow = true
    scene.add(rightWall)

    // Front low glass-and-plaster facade framing the Reception Entrance
    const frontLeftWall = new THREE.Mesh(new THREE.BoxGeometry(14.5, 1.8, 0.35), wallMat)
    frontLeftWall.position.set(-10.6, 0.9, 6.1)
    const frontRightWall = new THREE.Mesh(new THREE.BoxGeometry(14.5, 1.8, 0.35), wallMat)
    frontRightWall.position.set(10.6, 0.9, 6.1)
    scene.add(frontLeftWall, frontRightWall)

    // Entrance Archway Header
    const archMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.45 })
    const archTop = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.35, 0.5), archMat)
    archTop.position.set(0, 3.3, 6.1)
    const archL = new THREE.Mesh(new THREE.BoxGeometry(0.32, 3.3, 0.5), archMat)
    archL.position.set(-3.45, 1.65, 6.1)
    const archR = archL.clone()
    archR.position.x = 3.45
    scene.add(archTop, archL, archR)

    // 2. Spacious Courtyard Grass Lawn (Clickable for Dog Fetch!) + Stone Walkway
    const lawn = new THREE.Mesh(
      new THREE.BoxGeometry(36, 0.28, 7.6),
      new THREE.MeshStandardMaterial({ map: grassTex, roughness: 0.88 }),
    )
    lawn.position.set(0, -0.07, 10.0)
    lawn.receiveShadow = true
    lawn.userData = { isLawn: true }
    scene.add(lawn)

    const stonePath = new THREE.Mesh(
      new THREE.BoxGeometry(5.6, 0.08, 6.8),
      new THREE.MeshStandardMaterial({ map: stoneTex, roughness: 0.85 }),
    )
    stonePath.position.set(0, 0.09, 9.6)
    stonePath.receiveShadow = true
    scene.add(stonePath)

    // Outdoor Courtyard Pine Trees, Scooter, & Plants
    scene.add(buildPineTree(-15.5, 11.4, 1.15))
    scene.add(buildPineTree(-11.5, 12.2, 0.9))
    scene.add(buildPineTree(15.5, 11.2, 1.1))
    scene.add(buildPineTree(11.6, 12.0, 0.92))
    scene.add(buildPineTree(-16.5, -10.2, 1.0))
    scene.add(buildPineTree(16.5, -10.2, 1.05))
    scene.add(buildYellowScooter(6.8, 8.2))

    // 3. Central Circular "producktive." Reception Rug + Cozy Lounge Sofa & Coffee Table
    const logoRug = new THREE.Mesh(
      new THREE.CircleGeometry(3.4, 42),
      new THREE.MeshStandardMaterial({ map: logoRugTex, roughness: 0.9, transparent: true }),
    )
    logoRug.rotation.x = -Math.PI / 2
    logoRug.position.set(0, 0.09, 1.8)
    logoRug.receiveShadow = true
    scene.add(logoRug)

    // Zone accent rugs
    const addRug = (tex: THREE.CanvasTexture, x: number, z: number, w: number, d: number) => {
      const m = new THREE.Mesh(
        new THREE.PlaneGeometry(w, d),
        new THREE.MeshStandardMaterial({ map: tex, roughness: 0.92 }),
      )
      m.rotation.x = -Math.PI / 2
      m.position.set(x, 0.085, z)
      m.receiveShadow = true
      scene.add(m)
    }
    addRug(devRugTex, -12.3, -1.6, 6.2, 5.2)
    addRug(researchRugTex, -6.9, -1.4, 4.6, 4.6)
    addRug(bossRugTex, 9.6, 3.0, 5.6, 4.4)
    addRug(chillRugTex, -9.6, 3.0, 5.6, 4.4)

    // Yellow reception sofa + dark coffee table
    const sofaMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.65 })
    const sofaSeat = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.55, 1.25), sofaMat)
    sofaSeat.position.set(-4.2, 0.35, 3.2)
    sofaSeat.rotation.y = Math.PI / 2
    sofaSeat.castShadow = true
    const sofaBack = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.75, 0.32), sofaMat)
    sofaBack.position.set(-4.68, 0.75, 3.2)
    sofaBack.rotation.y = Math.PI / 2
    scene.add(sofaSeat, sofaBack)

    const coffeeTable = new THREE.Mesh(
      new THREE.CylinderGeometry(0.85, 0.85, 0.42, 16),
      new THREE.MeshStandardMaterial({ color: 0x292524, roughness: 0.5 }),
    )
    coffeeTable.position.set(-2.5, 0.28, 3.2)
    coffeeTable.castShadow = true
    scene.add(coffeeTable)

    // 4. Dev Lab Neon Wall Sign + Purple Glow + Bookshelves
    const neonSign = new THREE.Mesh(
      new THREE.BoxGeometry(3.8, 1.9, 0.12),
      new THREE.MeshStandardMaterial({ map: neonTex, emissive: 0x7e22ce, emissiveIntensity: 0.45 }),
    )
    neonSign.position.set(-12.4, 2.35, -10.8)
    scene.add(neonSign)

    const devGlow = new THREE.PointLight(0xa855f7, 2.2, 12)
    devGlow.position.set(-12.4, 2.6, -7.2)
    scene.add(devGlow)

    scene.add(buildBookshelf(-16.8, -6.5, Math.PI / 2))
    scene.add(buildBookshelf(-16.8, 2.8, Math.PI / 2))

    // 5. Glass Meeting Room + Conference Table + Whiteboard + Shared Memory Vault Crystal
    const glassMat = new THREE.MeshStandardMaterial({
      color: 0xe0f2fe,
      transparent: true,
      opacity: 0.24,
      roughness: 0.1,
    })
    const mrLeft = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.8, 6.2), glassMat)
    mrLeft.position.set(-5.2, 1.45, -7.8)
    const mrRight = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.8, 6.2), glassMat)
    mrRight.position.set(5.2, 1.45, -7.8)
    scene.add(mrLeft, mrRight)

    const wbGoals = new THREE.Mesh(
      new THREE.BoxGeometry(3.6, 2.1, 0.1),
      new THREE.MeshStandardMaterial({ map: wbGoalsTex, roughness: 0.35 }),
    )
    wbGoals.position.set(2.4, 2.35, -10.8)
    scene.add(wbGoals)

    const wbResearch = new THREE.Mesh(
      new THREE.BoxGeometry(3.2, 1.9, 0.1),
      new THREE.MeshStandardMaterial({ map: wbResearchTex, roughness: 0.35 }),
    )
    wbResearch.position.set(-17.55, 2.2, -1.8)
    wbResearch.rotation.y = Math.PI / 2
    scene.add(wbResearch)

    const vaultPos3 = to3D(VAULT_POS.x, VAULT_POS.y)
    const pedestal = new THREE.Mesh(
      new THREE.CylinderGeometry(0.85, 1.05, 0.65, 8),
      new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.45, metalness: 0.25 }),
    )
    pedestal.position.set(vaultPos3.x, 0.38, vaultPos3.z)
    pedestal.castShadow = true
    scene.add(pedestal)

    const vaultCrystal = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.95, 0),
      new THREE.MeshStandardMaterial({
        color: 0xfde047,
        emissive: 0xf59e0b,
        emissiveIntensity: 0.65,
        roughness: 0.18,
        metalness: 0.32,
      }),
    )
    vaultCrystal.position.set(vaultPos3.x, 2.05, vaultPos3.z)
    vaultCrystal.castShadow = true
    scene.add(vaultCrystal)

    const vaultLight = new THREE.PointLight(0xfde047, 2.2, 14)
    vaultLight.position.set(vaultPos3.x, 2.8, vaultPos3.z)
    scene.add(vaultLight)

    // 6. Break Room & Espresso Counter + Water Cooler + Cozy Blue Beanbag
    const espressoBar = new THREE.Mesh(
      new THREE.BoxGeometry(5.6, 1.1, 1.4),
      new THREE.MeshStandardMaterial({ color: 0xa16236, roughness: 0.65 }),
    )
    espressoBar.position.set(12.2, 0.6, -9.8)
    espressoBar.castShadow = true
    scene.add(espressoBar)

    const coffeeMaker = new THREE.Mesh(
      new THREE.BoxGeometry(0.75, 0.72, 0.65),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.35, metalness: 0.4 }),
    )
    coffeeMaker.position.set(11.2, 1.5, -9.8)
    scene.add(coffeeMaker)

    scene.add(buildWaterCooler(16.2, -8.8))

    const beanbag = new THREE.Mesh(
      new THREE.SphereGeometry(0.95, 16, 12),
      new THREE.MeshStandardMaterial({ color: 0x3b82f6, roughness: 0.85 }),
    )
    beanbag.scale.set(1.15, 0.62, 1.15)
    beanbag.position.set(14.8, 0.55, -5.6)
    beanbag.castShadow = true
    scene.add(beanbag)

    // Potted plants across the office
    const plantSpots: Array<[number, number]> = [
      [-16.2, -9.6],
      [-5.8, -9.8],
      [5.8, -9.8],
      [16.2, -1.6],
      [-4.2, 5.1],
      [4.2, 5.1],
      [16.4, 4.8],
      [-16.4, 4.8],
    ]
    plantSpots.forEach(([px, pz]) => scene.add(buildPottedPlant(px, pz, 0.95)))

    // Floating 3D Zone Signboards (great for navigating in WASD Walk Mode!)
    for (const zone of OFFICE_ZONES) {
      const sign = createZoneSignSprite(zone.name, zone.color)
      sign.position.set(zone.x, 3.6, zone.z)
      scene.add(sign)
    }

    // 7. 6 Detailed 3D Desk Setups with Textured Screens, Keyboards, Chairs, Lamps & Trophy
    const monitorMats = {} as Record<AgentId, THREE.MeshStandardMaterial>
    const deskWood = new THREE.MeshStandardMaterial({ color: 0xc98a50, roughness: 0.62 })
    const legMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.5 })
    const chairMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.55 })
    const kbMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.45 })
    const lampShadeMat = new THREE.MeshStandardMaterial({ color: 0xfde047, emissive: 0xfacc15, emissiveIntensity: 0.5 })
    const dividerMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.72 })

    for (const agent of Object.values(worldRef.current.agents)) {
      const p = to3D(agent.desk.x, agent.desk.y)
      const deskGroup = new THREE.Group()
      deskGroup.position.set(p.x, 0.06, p.z - 0.85)

      const top = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.14, 1.35), deskWood)
      top.position.y = 0.78
      top.castShadow = true
      top.receiveShadow = true
      deskGroup.add(top)

      for (const [lx, lz] of [
        [-1.24, -0.52],
        [1.24, -0.52],
        [-1.24, 0.52],
        [1.24, 0.52],
      ]) {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.76, 0.11), legMat)
        leg.position.set(lx, 0.38, lz)
        leg.castShadow = true
        deskGroup.add(leg)
      }

      const divider = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.62, 0.09), dividerMat)
      divider.position.set(0, 1.1, -0.64)
      deskGroup.add(divider)

      const stand = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.24, 0.14), legMat)
      stand.position.set(0, 0.94, -0.28)
      deskGroup.add(stand)

      const screenTex = createScreenTexture(agent.color)
      const monMat = new THREE.MeshStandardMaterial({
        map: screenTex,
        emissive: new THREE.Color(agent.color),
        emissiveIntensity: 0.18,
      })
      monitorMats[agent.id] = monMat
      const monitor = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.75, 0.09), monMat)
      monitor.position.set(0, 1.3, -0.28)
      monitor.castShadow = true
      deskGroup.add(monitor)

      const kb = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.045, 0.28), kbMat)
      kb.position.set(0, 0.87, 0.2)
      deskGroup.add(kb)

      const lampPost = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 0.44, 6), legMat)
      lampPost.position.set(1.05, 1.04, -0.28)
      const lampShade = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.2, 8), lampShadeMat)
      lampShade.position.set(1.05, 1.28, -0.28)
      deskGroup.add(lampPost, lampShade)

      const mug = new THREE.Mesh(
        new THREE.CylinderGeometry(0.08, 0.07, 0.16, 8),
        new THREE.MeshStandardMaterial({ color: 0xffffff }),
      )
      mug.position.set(-0.98, 0.92, 0.22)
      deskGroup.add(mug)

      // Golden trophy on Judge / Leader desk
      if (agent.id === 'judge') {
        const trophy = new THREE.Mesh(
          new THREE.CylinderGeometry(0.15, 0.08, 0.34, 8),
          new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.6, roughness: 0.2 }),
        )
        trophy.position.set(-1.02, 1.02, -0.26)
        deskGroup.add(trophy)
      }

      // Ergonomic Chair
      const seat = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.12, 0.7), chairMat)
      seat.position.set(0, 0.48, 1.02)
      const backrest = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.68, 0.12), chairMat)
      backrest.position.set(0, 0.84, 1.34)
      const chairStem = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 0.46, 6), legMat)
      chairStem.position.set(0, 0.23, 1.02)
      deskGroup.add(seat, backrest, chairStem)

      scene.add(deskGroup)
    }

    // 8. 6 Personality 3D Duck Agents (with Eyes, Webbed Legs, Textures & Outfits!)
    const duckMeshes = {} as Record<AgentId, DuckRig>
    for (const agent of Object.values(worldRef.current.agents)) {
      const pSpec = AGENT_PERSONALITY_MAP[agent.id]
      const built = buildPersonalityDuck({
        personality: pSpec.personality,
        bodyColor: pSpec.bodyColor,
        agentId: agent.id,
        scale: 1.05,
      })
      const p = to3D(agent.x, agent.y)
      built.group.position.set(p.x, 0.08, p.z)
      scene.add(built.group)
      duckMeshes[agent.id] = built
    }

    // 9. 3D Biscuit the Corgi + Bouncing 3D Tennis Ball
    const dog3D = build3DCorgi()
    scene.add(dog3D.group)

    const ball3D = new THREE.Mesh(
      new THREE.SphereGeometry(0.24, 12, 12),
      new THREE.MeshStandardMaterial({ color: 0xd9f99d, emissive: 0xa3e635, emissiveIntensity: 0.4 }),
    )
    ball3D.castShadow = true
    ball3D.visible = false
    scene.add(ball3D)

    const packetGroup = new THREE.Group()
    scene.add(packetGroup)

    // Pointer Interaction: Click Duck / Click Lawn Fetch + Drag-to-Look in Walk Mode
    const raycaster = new THREE.Raycaster()
    const pointer = new THREE.Vector2()
    let downX = 0
    let downY = 0
    let draggingLook = false
    let lastLookX = 0
    let lastLookY = 0

    function onPointerDown(e: PointerEvent) {
      downX = e.clientX
      downY = e.clientY
      if (walkModeRef.current) {
        draggingLook = true
        lastLookX = e.clientX
        lastLookY = e.clientY
      }
    }

    function onPointerMove(e: PointerEvent) {
      if (!walkModeRef.current || !draggingLook) return
      const dx = e.clientX - lastLookX
      const dy = e.clientY - lastLookY
      lastLookX = e.clientX
      lastLookY = e.clientY
      walkPoseRef.current.yaw -= dx * 0.0045
      walkPoseRef.current.pitch = Math.max(-0.65, Math.min(0.55, walkPoseRef.current.pitch - dy * 0.0035))
    }

    function onPointerUp(e: PointerEvent) {
      draggingLook = false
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
    window.addEventListener('pointermove', onPointerMove)
    window.addEventListener('pointerup', onPointerUp)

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
    let lastSkyIdx = 1
    let prevWalkMode = false
    let lastZoneId = OFFICE_ZONES[0].id

    const cFrom = new THREE.Color()
    const cTo = new THREE.Color()

    function animate(now: number) {
      const dt = Math.min((now - lastTime) / 1000, 0.05)
      lastTime = now
      const world = worldRef.current
      stepWorld(world, dt)

      // Smooth Day -> Afternoon -> Evening -> Night -> Morning transition (~5 min per portion)
      skyTimeRef.current = (skyTimeRef.current + dt) % TOTAL_CYCLE_SECONDS
      const rawIdx = skyTimeRef.current / PORTION_SECONDS
      const idxA = Math.floor(rawIdx) % SKY_CYCLE.length
      const idxB = (idxA + 1) % SKY_CYCLE.length
      const alpha = rawIdx - Math.floor(rawIdx)
      const a = SKY_CYCLE[idxA]
      const b = SKY_CYCLE[idxB]

      if (idxA !== lastSkyIdx) {
        lastSkyIdx = idxA
        setSkyIndex(idxA)
      }

      cFrom.setHex(a.bg)
      cTo.setHex(b.bg)
      ;(scene.background as THREE.Color).copy(cFrom).lerp(cTo, alpha)

      cFrom.setHex(a.fog)
      cTo.setHex(b.fog)
      if (scene.fog instanceof THREE.Fog) {
        scene.fog.color.copy(cFrom).lerp(cTo, alpha)
      }

      cFrom.setHex(a.sunColor)
      cTo.setHex(b.sunColor)
      sun.color.copy(cFrom).lerp(cTo, alpha)
      sun.intensity = a.sunIntensity + (b.sunIntensity - a.sunIntensity) * alpha
      sun.position.set(
        a.sunPos[0] + (b.sunPos[0] - a.sunPos[0]) * alpha,
        a.sunPos[1] + (b.sunPos[1] - a.sunPos[1]) * alpha,
        a.sunPos[2] + (b.sunPos[2] - a.sunPos[2]) * alpha,
      )

      cFrom.setHex(a.ambColor)
      cTo.setHex(b.ambColor)
      hemi.color.copy(cFrom).lerp(cTo, alpha)
      hemi.intensity = a.ambIntensity + (b.ambIntensity - a.ambIntensity) * alpha

      // Spin glowing Shared Memory Vault crystal
      vaultCrystal.rotation.y += dt * (1.25 + world.vaultPulse * 4)
      vaultCrystal.position.y = 2.05 + Math.sin(world.elapsed * 2.5) * 0.16
      vaultLight.intensity = 1.9 + world.vaultPulse * 2.4

      // Sync 6 Personality 3D Ducks
      for (const agent of Object.values(world.agents)) {
        const d = duckMeshes[agent.id]
        const p = to3D(agent.x, agent.y)
        const isMoving = agent.status === 'working' || agent.status === 'wandering'
        const hop = Math.abs(Math.sin(agent.bobPhase)) * (isMoving ? 0.12 : 0.025)
        d.group.position.set(p.x, 0.08 + hop, p.z)
        const targetYaw = agent.facing === 1 ? Math.PI / 5 : -Math.PI / 5
        d.group.rotation.y += (targetYaw - d.group.rotation.y) * 0.14

        animateDuckWalk(d, agent.bobPhase, isMoving, agent.status === 'working')
        d.packetMesh.visible = agent.carryingPacket
        d.ringMesh.visible = selectedRef.current === agent.id

        monitorMats[agent.id].emissiveIntensity = agent.status === 'working' ? 0.85 : 0.18
      }

      // Sync 3D Biscuit the Corgi + Tennis Ball
      const dogPos = to3D(world.dog.x, world.dog.y)
      const dogMoving = world.dog.state === 'chasing' || world.dog.state === 'returning'
      const dogHop = Math.abs(Math.sin(world.dog.bobPhase)) * (dogMoving ? 0.22 : 0.03)
      dog3D.group.position.set(dogPos.x, 0.08 + dogHop, dogPos.z)
      dog3D.group.rotation.y = world.dog.facing === 1 ? Math.PI / 2 : -Math.PI / 2
      dog3D.tail.rotation.z = Math.sin(world.elapsed * 16) * 0.45
      dog3D.legs.forEach((leg, i) => {
        const dir = i % 2 === 0 ? 1 : -1
        leg.rotation.x = dogMoving ? Math.sin(world.dog.bobPhase * 1.6) * 0.55 * dir : 0
      })

      ball3D.visible = world.ball.active
      if (world.ball.active) {
        const bp = to3D(world.ball.x, world.ball.y)
        const arcH = world.ball.heldByDog ? 0.7 : 0.24 + Math.sin(world.ball.flight * Math.PI) * 2.4
        ball3D.position.set(bp.x, arcH, bp.z)
      }

      // Sync flying 3D memory packets
      while (packetGroup.children.length > world.packets.length) {
        packetGroup.remove(packetGroup.children[packetGroup.children.length - 1])
      }
      while (packetGroup.children.length < world.packets.length) {
        const m = new THREE.Mesh(
          new THREE.BoxGeometry(0.36, 0.26, 0.36),
          new THREE.MeshStandardMaterial({ color: 0xfde047, emissive: 0xf59e0b, emissiveIntensity: 0.75 }),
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
          1.3 + Math.sin(t * Math.PI) * 2.5,
          from3.z + (to3.z - from3.z) * t,
        )
        mesh.rotation.y += dt * 4
      })

      // Camera Controller: WASD Walk Into Office Mode (0.5x ultra-wide POV) vs Orbit Overview Mode
      if (walkModeRef.current) {
        if (!prevWalkMode) {
          controls.enabled = false
          prevWalkMode = true
          camera.rotation.order = 'YXZ'
          camera.zoom = 0.5
          camera.updateProjectionMatrix()
        }
        const pose = walkPoseRef.current
        const keys = keysRef.current

        // Q/E keyboard turn
        if (keys['q']) pose.yaw += 1.9 * dt
        if (keys['e']) pose.yaw -= 1.9 * dt

        const fwdInput = (keys['w'] || keys['arrowup'] ? 1 : 0) - (keys['s'] || keys['arrowdown'] ? 1 : 0)
        const strafeInput = (keys['d'] || keys['arrowright'] ? 1 : 0) - (keys['a'] || keys['arrowleft'] ? 1 : 0)

        const speed = 7.4
        if (fwdInput !== 0 || strafeInput !== 0) {
          const sinY = Math.sin(pose.yaw)
          const cosY = Math.cos(pose.yaw)
          // Forward vector is (-sinY, -cosY), right vector is (cosY, -sinY)
          const moveX = (-sinY * fwdInput + cosY * strafeInput) * speed * dt
          const moveZ = (-cosY * fwdInput - sinY * strafeInput) * speed * dt
          pose.x = Math.max(-16.5, Math.min(16.5, pose.x + moveX))
          pose.z = Math.max(-9.8, Math.min(12.2, pose.z + moveZ))
          pose.bobPhase += dt * 9.5

          const zone = detectZone(pose.x, pose.z)
          if (zone.id !== lastZoneId) {
            lastZoneId = zone.id
            setCurrentZone(zone)
          }
        }

        const stepBob = fwdInput !== 0 || strafeInput !== 0 ? Math.abs(Math.sin(pose.bobPhase)) * 0.11 : 0
        camera.position.set(pose.x, pose.y + stepBob, pose.z)
        // YXZ Euler order prevents upside-down gimbal flips when turning 360 degrees
        camera.rotation.set(pose.pitch, pose.yaw, -strafeInput * 0.025)
      } else {
        if (prevWalkMode) {
          prevWalkMode = false
          controls.enabled = true
          camera.rotation.order = 'XYZ'
          camera.zoom = 1
          camera.updateProjectionMatrix()
          camera.position.set(0, 21.5, 23.5)
          controls.target.set(0, 0.6, 0.5)
          camera.rotation.z = 0
        }
        controls.update()
      }

      renderer.render(scene, camera)
      rafId = window.requestAnimationFrame(animate)
    }

    rafId = window.requestAnimationFrame(animate)

    return () => {
      window.cancelAnimationFrame(rafId)
      resizeObserver.disconnect()
      renderer.domElement.removeEventListener('pointerdown', onPointerDown)
      window.removeEventListener('pointermove', onPointerMove)
      window.removeEventListener('pointerup', onPointerUp)
      controls.dispose()
      woodTex.dispose()
      grassTex.dispose()
      wallTex.dispose()
      stoneTex.dispose()
      logoRugTex.dispose()
      devRugTex.dispose()
      bossRugTex.dispose()
      chillRugTex.dispose()
      researchRugTex.dispose()
      wbGoalsTex.dispose()
      wbResearchTex.dispose()
      neonTex.dispose()
      renderer.dispose()
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement)
      }
    }
  }, [worldRef])

  function toggleWalkMode() {
    setWalkMode((prev) => {
      const next = !prev
      if (next) {
        walkPoseRef.current = { x: 0, y: 2.35, z: 5.2, yaw: 0, pitch: -0.06, bobPhase: 0 }
        setCurrentZone(OFFICE_ZONES[0])
      }
      return next
    })
  }

  function teleportToZone(zone: OfficeZone) {
    if (!walkMode) setWalkMode(true)
    walkPoseRef.current = {
      x: zone.spawnX,
      y: 2.35,
      z: zone.spawnZ,
      yaw: zone.spawnYaw,
      pitch: -0.06,
      bobPhase: 0,
    }
    setCurrentZone(zone)
  }

  return (
    <div className="canvas-frame world-3d-frame">
      <div className="world-3d-hud">
        <div className="hud-left-group">
          <span className="hud-badge">VAULT ({memoryCount})</span>
          <button
            type="button"
            className={`hud-walk-btn ${walkMode ? 'is-walking' : ''}`}
            onClick={toggleWalkMode}
          >
            {walkMode ? 'Exit Walk (ESC)' : '🚶 Walk Office (WASD)'}
          </button>
          {walkMode && (
            <div className="walk-compact-bar">
              <span className="walk-dot" />
              <select
                className="walk-zone-select"
                aria-label="Jump to office section"
                value={currentZone.id}
                onChange={(e) => {
                  const found = OFFICE_ZONES.find((z) => z.id === e.target.value)
                  if (found) teleportToZone(found)
                }}
              >
                {OFFICE_ZONES.map((z) => (
                  <option key={z.id} value={z.id}>
                    📍 {z.name}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        <button type="button" className="hud-sky-btn" onClick={advanceSkyPhase} title="Auto-cycles every 5 min (Click or press T to skip)">
          {SKY_CYCLE[skyIndex].label} (T)
        </button>
      </div>

      <div ref={mountRef} className="world-3d-mount" aria-label="3D Three.js ProDucktive Duck Agent Office" />

      <div className="world-3d-foot">
        {walkMode
          ? 'WASD move · Drag look · ESC exit'
          : 'Drag orbit · Scroll zoom · Click duck or grass'}
      </div>
    </div>
  )
}
