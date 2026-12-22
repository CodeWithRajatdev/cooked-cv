import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { animateDuckWalk, buildPersonalityDuck, type DuckPersonality, type DuckRig } from '../world/duckBuilder'
import {
  createGrassTexture,
  createLogoRugTexture,
  createWallPlasterTexture,
  createWhiteboardTexture,
  createWoodPlankTexture,
  createZoneSignSprite,
} from '../world/textures'

interface Landing3DProps {
  onEnterHq: () => void
  onOpenCouncil: () => void
  onOpenApi: () => void
}

interface HeroDuckConfig {
  personality: DuckPersonality
  label: string
  badgeBg: string
  bodyColor: number
  x: number
  z: number
  yaw: number
  scale: number
}

const HERO_DUCKS: HeroDuckConfig[] = [
  { personality: 'dreamer', label: 'DreamerDuck', badgeBg: '#93c5fd', bodyColor: 0xffe07d, x: -3.2, z: 0.75, yaw: 0.24, scale: 1.08 },
  { personality: 'code', label: 'CodeDuck', badgeBg: '#d8b4fe', bodyColor: 0xffd95a, x: -1.4, z: 0.05, yaw: 0.12, scale: 1.12 },
  { personality: 'leader', label: 'LeaderDuck', badgeBg: '#fde047', bodyColor: 0xffd84d, x: 0.4, z: -0.5, yaw: 0.0, scale: 1.18 },
  { personality: 'thinker', label: 'ThinkerDuck', badgeBg: '#86efac', bodyColor: 0xffd24c, x: 2.2, z: 0.05, yaw: -0.12, scale: 1.12 },
  { personality: 'chill', label: 'ChillDuck', badgeBg: '#fda4af', bodyColor: 0xffe066, x: 3.9, z: 0.75, yaw: -0.24, scale: 1.08 },
]

function buildPottedPlant(x: number, z: number): THREE.Group {
  const g = new THREE.Group()
  const pot = new THREE.Mesh(
    new THREE.CylinderGeometry(0.28, 0.2, 0.42, 10),
    new THREE.MeshStandardMaterial({ color: 0xc26d43, roughness: 0.75 }),
  )
  pot.position.y = 0.21
  pot.castShadow = true
  g.add(pot)

  const leafMat = new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.65 })
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2
    const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.65, 6), leafMat)
    leaf.position.set(Math.cos(a) * 0.14, 0.65, Math.sin(a) * 0.14)
    leaf.rotation.z = Math.cos(a) * 0.35
    leaf.rotation.x = Math.sin(a) * 0.35
    leaf.castShadow = true
    g.add(leaf)
  }
  g.position.set(x, 0, z)
  return g
}

export function Landing3D({ onEnterHq, onOpenCouncil, onOpenApi }: Landing3DProps) {
  const mountRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    const container = mountRef.current
    if (!container) return

    const scene = new THREE.Scene()
    scene.background = new THREE.Color(0xc8e8ff)
    scene.fog = new THREE.Fog(0xc8e8ff, 16, 42)

    const camera = new THREE.PerspectiveCamera(42, container.clientWidth / container.clientHeight, 0.1, 100)
    // Low eye-level camera for "walking on the floor" feel, framed so all 5 ducks sit above bottom bar
    camera.position.set(0.35, 2.25, 9.6)
    camera.lookAt(0.35, 0.25, -0.4)

    const renderer = new THREE.WebGLRenderer({ antialias: true })
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
    renderer.setSize(container.clientWidth, container.clientHeight)
    renderer.toneMapping = THREE.ACESFilmicToneMapping
    renderer.toneMappingExposure = 1.06
    renderer.shadowMap.enabled = true
    renderer.shadowMap.type = THREE.PCFShadowMap
    container.appendChild(renderer.domElement)

    // Key-Fill-Rim lighting rig
    scene.add(new THREE.HemisphereLight(0xe0f2fe, 0xd4a373, 0.95))
    const sun = new THREE.DirectionalLight(0xfff5e0, 1.65)
    sun.position.set(8, 14, 11)
    sun.castShadow = true
    sun.shadow.mapSize.set(2048, 2048)
    sun.shadow.camera.left = -10
    sun.shadow.camera.right = 10
    sun.shadow.camera.top = 10
    sun.shadow.camera.bottom = -10
    scene.add(sun)

    const warmFill = new THREE.PointLight(0xfde68a, 1.4, 18)
    warmFill.position.set(0.4, 3.8, 3.2)
    scene.add(warmFill)

    // Textured wood office floor extending toward the visitor
    const woodTex = createWoodPlankTexture(10, 8)
    const floor = new THREE.Mesh(
      new THREE.BoxGeometry(22, 0.4, 16),
      new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.72, metalness: 0.04 }),
    )
    floor.position.set(0.4, -0.2, 1.5)
    floor.receiveShadow = true
    scene.add(floor)

    // Sunlit grass terrace rim outside the back/sides
    const grassTex = createGrassTexture(12, 8)
    const lawn = new THREE.Mesh(
      new THREE.BoxGeometry(36, 0.3, 28),
      new THREE.MeshStandardMaterial({ map: grassTex, roughness: 0.88 }),
    )
    lawn.position.set(0.4, -0.32, 0)
    lawn.receiveShadow = true
    scene.add(lawn)

    // Cozy back plaster wall with wainscoting + goals whiteboard
    const wallTex = createWallPlasterTexture(7, 1)
    const backWall = new THREE.Mesh(
      new THREE.BoxGeometry(22, 5.2, 0.35),
      new THREE.MeshStandardMaterial({ map: wallTex, roughness: 0.82 }),
    )
    backWall.position.set(0.4, 2.5, -5.2)
    backWall.receiveShadow = true
    scene.add(backWall)

    const wbTex = createWhiteboardTexture('Duck Works Goals:', ['Ship 3D HQ', 'Share Memory Vault', 'Stay ProDucktive!'])
    const whiteboard = new THREE.Mesh(
      new THREE.BoxGeometry(3.6, 2.1, 0.08),
      new THREE.MeshStandardMaterial({ map: wbTex, roughness: 0.35 }),
    )
    whiteboard.position.set(4.8, 2.75, -4.98)
    scene.add(whiteboard)

    // Circular "producktive." rug right under the 5 ducks
    const rugTex = createLogoRugTexture()
    const logoRug = new THREE.Mesh(
      new THREE.CircleGeometry(3.2, 40),
      new THREE.MeshStandardMaterial({ map: rugTex, roughness: 0.9, transparent: true }),
    )
    logoRug.rotation.x = -Math.PI / 2
    logoRug.position.set(0.4, 0.015, 0.9)
    logoRug.receiveShadow = true
    scene.add(logoRug)

    // Rotating glowing Shared Memory Vault Crystal behind LeaderDuck
    const pedestal = new THREE.Mesh(
      new THREE.CylinderGeometry(0.65, 0.8, 0.5, 8),
      new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.5, metalness: 0.2 }),
    )
    pedestal.position.set(0.4, 0.25, -2.55)
    pedestal.castShadow = true
    scene.add(pedestal)

    const crystal = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.85, 0),
      new THREE.MeshStandardMaterial({
        color: 0xfde047,
        emissive: 0xf59e0b,
        emissiveIntensity: 0.65,
        roughness: 0.18,
        metalness: 0.32,
      }),
    )
    crystal.position.set(0.4, 2.1, -2.55)
    crystal.castShadow = true
    scene.add(crystal)

    const vaultGlow = new THREE.PointLight(0xfde047, 2.2, 12)
    vaultGlow.position.set(0.4, 2.3, -2.2)
    scene.add(vaultGlow)

    // Cozy potted plants framing the 5-duck lineup
    scene.add(buildPottedPlant(-5.2, -3.4))
    scene.add(buildPottedPlant(6.0, -3.4))
    scene.add(buildPottedPlant(-5.6, 2.2))
    scene.add(buildPottedPlant(6.3, 2.2))

    // 5 Front-Facing Personality Ducks standing on the floor
    const heroRigs: Array<{ rig: DuckRig; cfg: HeroDuckConfig }> = HERO_DUCKS.map((cfg) => {
      const rig = buildPersonalityDuck({
        personality: cfg.personality,
        bodyColor: cfg.bodyColor,
        scale: cfg.scale,
      })
      rig.group.position.set(cfg.x, 0, cfg.z)
      rig.group.rotation.y = cfg.yaw

      const nameTag = createZoneSignSprite(cfg.label, cfg.badgeBg)
      nameTag.scale.set(1.42, 0.36, 1)
      nameTag.position.set(0, 1.85, 0)
      rig.group.add(nameTag)

      scene.add(rig.group)
      return { rig, cfg }
    })

    // Soft floating clouds visible above the back wall
    const clouds: THREE.Group[] = []
    const cloudMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.92 })
    for (let i = 0; i < 4; i++) {
      const c = new THREE.Group()
      const b1 = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.65, 1.1), cloudMat)
      const b2 = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.55, 0.9), cloudMat)
      b2.position.set(0.5, 0.4, 0)
      c.add(b1, b2)
      c.position.set(-10 + i * 6.8, 6.2 + (i % 2) * 0.9, -11 - i * 1.4)
      scene.add(c)
      clouds.push(c)
    }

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
    let t = 0
    function animate() {
      t += 0.016

      // Gentle walking-on-the-floor camera stride bob + subtle roll tilt
      const walkBobY = Math.abs(Math.sin(t * 2.4)) * 0.09
      const walkSwayX = Math.sin(t * 1.2) * 0.14
      const desiredX = 0.35 + walkSwayX
      const desiredY = 2.15 + walkBobY
      const desiredZ = 9.5 + Math.sin(t * 0.7) * 0.25

      camera.position.x += (desiredX - camera.position.x) * 0.05
      camera.position.y += (desiredY - camera.position.y) * 0.08
      camera.position.z += (desiredZ - camera.position.z) * 0.04
      camera.lookAt(0.35, 0.22, -0.35)
      // Subtle floor-walk camera roll tilt
      camera.rotation.z = Math.sin(t * 1.2) * 0.016

      crystal.rotation.y = t * 1.15
      crystal.position.y = 2.1 + Math.sin(t * 2.4) * 0.15

      // Animate all 5 front-facing ducks with lively idle waddles, nods & wing waves
      heroRigs.forEach(({ rig, cfg }, idx) => {
        const phase = t * 2.6 + idx * 1.15
        animateDuckWalk(rig, phase, true, idx === 2)
        rig.group.position.y = Math.abs(Math.sin(phase * 0.7)) * 0.06
        rig.group.rotation.y = cfg.yaw + Math.sin(t * 0.9 + idx) * 0.07
      })

      clouds.forEach((c, idx) => {
        c.position.x += 0.009 + idx * 0.002
        if (c.position.x > 16) c.position.x = -16
      })

      renderer.render(scene, camera)
      rafId = window.requestAnimationFrame(animate)
    }
    rafId = window.requestAnimationFrame(animate)

    return () => {
      window.cancelAnimationFrame(rafId)
      resizeObserver.disconnect()
      woodTex.dispose()
      grassTex.dispose()
      wallTex.dispose()
      wbTex.dispose()
      rugTex.dispose()
      renderer.dispose()
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement)
      }
    }
  }, [])

  return (
    <div className="landing-3d-shell">
      <div ref={mountRef} className="landing-3d-canvas" aria-hidden="true" />

      <div className="landing-overlay">
        <div className="landing-topbar">
          <div className="sidebar-brand">
            <span className="brand-square">🦆</span>
            <span className="brand-word">PRODUCKTIVE</span>
          </div>
          <span className="live-chip is-live">3D LIVING AGENT HQ · SHARED MEMORY VAULT</span>
        </div>

        <div className="landing-hero-card">
          <div className="landing-hero-copy">
            <div className="landing-kicker">PRODUCKTIVE.IN · LARPATHON</div>
            <h1 className="landing-title">What do my AI agents do all day?</h1>
            <p className="landing-sub">
              5 personality AI ducks sharing <strong>one big Memory Vault</strong> — walk into their 3D HQ with WASD, run Council, and play fetch with Biscuit.
            </p>
          </div>
          <div className="landing-ctas">
            <button type="button" className="btn-brutal btn-yellow btn-lg" onClick={onEnterHq}>
              ENTER 3D HQ →
            </button>
            <button type="button" className="btn-brutal btn-pink btn-lg" onClick={onOpenCouncil}>
              ⚡ DUCK COUNCIL (3+1)
            </button>
            <button type="button" className="btn-brutal btn-white btn-lg" onClick={onOpenApi}>
              &lt;&gt; CONNECT AGENT API
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
