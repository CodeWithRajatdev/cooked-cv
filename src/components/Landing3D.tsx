import { useEffect, useRef } from 'react'
import * as THREE from 'three'

interface Landing3DProps {
  onEnterHq: () => void
  onOpenCouncil: () => void
  onOpenApi: () => void
}

export function Landing3D({ onEnterHq, onOpenCouncil, onOpenApi }: Landing3DProps) {
  const mountRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    const container = mountRef.current
    if (!container) return

    const scene = new THREE.Scene()
    scene.background = new THREE.Color(0xbfe6ff)
    scene.fog = new THREE.Fog(0xbfe6ff, 18, 44)

    const camera = new THREE.PerspectiveCamera(44, container.clientWidth / container.clientHeight, 0.1, 100)
    camera.position.set(0, 7.2, 13.5)
    camera.lookAt(0, 1.0, 0)

    const renderer = new THREE.WebGLRenderer({ antialias: true })
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
    renderer.setSize(container.clientWidth, container.clientHeight)
    renderer.shadowMap.enabled = true
    renderer.shadowMap.type = THREE.PCFShadowMap
    container.appendChild(renderer.domElement)

    scene.add(new THREE.AmbientLight(0xe0f2fe, 0.95))
    const sun = new THREE.DirectionalLight(0xfff8e7, 1.6)
    sun.position.set(9, 16, 10)
    sun.castShadow = true
    scene.add(sun)

    // Floating 3D Island Group
    const island = new THREE.Group()
    scene.add(island)

    const rock = new THREE.Mesh(
      new THREE.CylinderGeometry(6.8, 3.6, 2.6, 8),
      new THREE.MeshStandardMaterial({ color: 0x78716c, roughness: 0.9 }),
    )
    rock.position.y = -1.4
    island.add(rock)

    const grass = new THREE.Mesh(
      new THREE.CylinderGeometry(7.0, 6.8, 0.5, 8),
      new THREE.MeshStandardMaterial({ color: 0x86d378, roughness: 0.8 }),
    )
    grass.position.y = 0.05
    grass.receiveShadow = true
    island.add(grass)

    // Central wooden HQ deck + rotating glowing Memory Vault Crystal
    const deck = new THREE.Mesh(
      new THREE.CylinderGeometry(3.4, 3.5, 0.22, 8),
      new THREE.MeshStandardMaterial({ color: 0xf2d3a2, roughness: 0.7 }),
    )
    deck.position.y = 0.38
    deck.receiveShadow = true
    island.add(deck)

    const crystal = new THREE.Mesh(
      new THREE.OctahedronGeometry(1.1, 0),
      new THREE.MeshStandardMaterial({
        color: 0xfde047,
        emissive: 0xf59e0b,
        emissiveIntensity: 0.55,
        roughness: 0.2,
        metalness: 0.3,
      }),
    )
    crystal.position.y = 2.1
    crystal.castShadow = true
    island.add(crystal)

    const vaultGlow = new THREE.PointLight(0xfde047, 1.8, 12)
    vaultGlow.position.set(0, 2.5, 0)
    island.add(vaultGlow)

    // Low-poly pine trees around the island rim
    const pinePositions = [
      [-4.6, -2.2],
      [4.5, -2.5],
      [-4.2, 2.8],
      [4.4, 2.4],
    ]
    for (const [px, pz] of pinePositions) {
      const tree = new THREE.Group()
      const trunk = new THREE.Mesh(
        new THREE.CylinderGeometry(0.14, 0.2, 0.7, 7),
        new THREE.MeshStandardMaterial({ color: 0x854d0e }),
      )
      trunk.position.y = 0.65
      const foliage = new THREE.Mesh(
        new THREE.ConeGeometry(0.75, 1.5, 7),
        new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.75 }),
      )
      foliage.position.y = 1.6
      foliage.castShadow = true
      tree.add(trunk, foliage)
      tree.position.set(px, 0, pz)
      island.add(tree)
    }

    // 4 Orbiting 3D Duck Agents strolling gently around the Memory Vault
    const duckColors = [0xfb923c, 0x38bdf8, 0x34d399, 0xf472b6]
    const ducks: THREE.Group[] = duckColors.map((hex) => {
      const g = new THREE.Group()
      const mat = new THREE.MeshStandardMaterial({ color: hex, roughness: 0.45 })
      const body = new THREE.Mesh(new THREE.SphereGeometry(0.45, 14, 12), mat)
      body.scale.set(1, 0.88, 1.15)
      body.position.y = 0.45
      body.castShadow = true
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.34, 14, 12), mat)
      head.position.set(0, 0.94, 0.14)
      head.castShadow = true
      const bill = new THREE.Mesh(
        new THREE.BoxGeometry(0.24, 0.1, 0.22),
        new THREE.MeshStandardMaterial({ color: 0xf97316 }),
      )
      bill.position.set(0, 0.9, 0.48)
      g.add(body, head, bill)
      island.add(g)
      return g
    })

    // Soft floating clouds
    const clouds: THREE.Group[] = []
    const cloudMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9 })
    for (let i = 0; i < 4; i++) {
      const c = new THREE.Group()
      const b1 = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.65, 1.1), cloudMat)
      const b2 = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.55, 0.9), cloudMat)
      b2.position.set(0.5, 0.4, 0)
      c.add(b1, b2)
      c.position.set(-10 + i * 6.5, 5.2 + (i % 2) * 1.1, -6 - i * 1.5)
      scene.add(c)
      clouds.push(c)
    }

    // Interactive mouse parallax
    let targetMouseX = 0
    let targetMouseY = 0
    function onMove(e: PointerEvent) {
      targetMouseX = (e.clientX / window.innerWidth - 0.5) * 2
      targetMouseY = (e.clientY / window.innerHeight - 0.5) * 2
    }
    window.addEventListener('pointermove', onMove)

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
      t += 0.012
      island.position.y = Math.sin(t * 1.1) * 0.2
      island.rotation.y += (targetMouseX * 0.35 - island.rotation.y) * 0.04
      camera.position.y += (7.2 - targetMouseY * 1.1 - camera.position.y) * 0.04
      camera.lookAt(0, 1.0, 0)

      crystal.rotation.y = t * 1.1
      crystal.position.y = 2.1 + Math.sin(t * 2.2) * 0.18

      ducks.forEach((d, idx) => {
        const a = t * 0.45 + (idx * Math.PI) / 2
        d.position.set(Math.cos(a) * 2.55, 0.48 + Math.abs(Math.sin(t * 3 + idx)) * 0.1, Math.sin(a) * 2.55)
        d.rotation.y = -a
      })

      clouds.forEach((c, idx) => {
        c.position.x += 0.008 + idx * 0.002
        if (c.position.x > 14) c.position.x = -14
      })

      renderer.render(scene, camera)
      rafId = window.requestAnimationFrame(animate)
    }
    rafId = window.requestAnimationFrame(animate)

    return () => {
      window.cancelAnimationFrame(rafId)
      window.removeEventListener('pointermove', onMove)
      resizeObserver.disconnect()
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
          <div className="landing-kicker">PRODUCKTIVE.IN · LARPATHON</div>
          <h1 className="landing-title">What do my AI agents do all day?</h1>
          <p className="landing-sub">
            One integrated AI agent + any local or cloud bot you connect — all sharing <strong>one big Memory Vault</strong>.
            Watch your 3D Duck agents roam their HQ, debate in Council, build your live Memory Graph, and play fetch with Biscuit.
          </p>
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
