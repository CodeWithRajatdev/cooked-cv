import { useEffect, useRef, useState } from 'react'
import { hitTestAgent, stepWorld, VAULT_POS, WORLD_H, WORLD_W } from '../world/simulation'
import type { AgentId, OfficeWorld, WorldAgent } from '../world/types'

interface AgentOfficeCanvasProps {
  worldRef: React.MutableRefObject<OfficeWorld>
  selectedAgentId: AgentId | null
  memoryCount: number
  onSelectAgent: (id: AgentId | null) => void
  onThrowBallAt: (x: number, y: number) => void
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  ctx.beginPath()
  ctx.roundRect(x, y, w, h, r)
}

function drawPlant(ctx: CanvasRenderingContext2D, x: number, y: number) {
  ctx.fillStyle = '#c26d4a'
  ctx.strokeStyle = '#1f2937'
  ctx.lineWidth = 2
  drawRoundedRect(ctx, x - 9, y - 4, 18, 14, 4)
  ctx.fill()
  ctx.stroke()

  ctx.fillStyle = '#34a853'
  ctx.beginPath()
  ctx.arc(x - 7, y - 10, 8, 0, Math.PI * 2)
  ctx.arc(x + 7, y - 10, 8, 0, Math.PI * 2)
  ctx.arc(x, y - 16, 9, 0, Math.PI * 2)
  ctx.fill()
  ctx.stroke()
}

function drawDesk(ctx: CanvasRenderingContext2D, x: number, y: number, active: boolean, label: string) {
  // Chair behind desk
  ctx.fillStyle = '#475569'
  ctx.strokeStyle = '#1f2937'
  ctx.lineWidth = 2
  drawRoundedRect(ctx, x - 12, y + 10, 24, 14, 5)
  ctx.fill()
  ctx.stroke()

  // Warm oak desk top
  ctx.fillStyle = '#d9a166'
  drawRoundedRect(ctx, x - 38, y - 28, 76, 32, 6)
  ctx.fill()
  ctx.stroke()

  // Monitor
  ctx.fillStyle = active ? '#86efac' : '#e2e8f0'
  drawRoundedRect(ctx, x - 16, y - 24, 32, 18, 3)
  ctx.fill()
  ctx.stroke()

  // Glow on active monitor
  if (active) {
    ctx.fillStyle = 'rgba(52, 211, 153, 0.25)'
    ctx.beginPath()
    ctx.arc(x, y - 14, 24, 0, Math.PI * 2)
    ctx.fill()
  }

  // Desk lamp
  ctx.fillStyle = '#facc15'
  ctx.beginPath()
  ctx.arc(x + 26, y - 18, 5, 0, Math.PI * 2)
  ctx.fill()
  ctx.stroke()

  // Tiny desk nameplate
  ctx.fillStyle = '#475569'
  ctx.font = '700 9px "Space Mono", monospace'
  ctx.textAlign = 'center'
  ctx.fillText(label, x, y + 36)
}

function drawOfficeEnvironment(ctx: CanvasRenderingContext2D, world: OfficeWorld, memoryCount: number) {
  // 1. Warm honey wood plank floor
  ctx.fillStyle = '#f2d3a2'
  ctx.fillRect(0, 0, WORLD_W, 438)

  ctx.strokeStyle = 'rgba(146, 98, 48, 0.14)'
  ctx.lineWidth = 1
  for (let y = 24; y < 438; y += 24) {
    ctx.beginPath()
    ctx.moveTo(0, y)
    ctx.lineTo(WORLD_W, y)
    ctx.stroke()
  }

  // Soft cream wall trim at top
  ctx.fillStyle = '#fff9ee'
  ctx.fillRect(0, 0, WORLD_W, 38)
  ctx.strokeStyle = '#1f2937'
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.moveTo(0, 38)
  ctx.lineTo(WORLD_W, 38)
  ctx.stroke()

  // Sunlit arched windows on top wall
  for (const wx of [90, 195, 765, 870]) {
    ctx.fillStyle = '#bae6fd'
    drawRoundedRect(ctx, wx - 28, 6, 56, 26, 12)
    ctx.fill()
    ctx.stroke()
  }

  // 2. Top-Left Lounge Rug + Coral Sofa + Bookshelf
  ctx.fillStyle = '#fff5e4'
  ctx.strokeStyle = '#d6c2a3'
  ctx.lineWidth = 2
  drawRoundedRect(ctx, 26, 50, 250, 126, 14)
  ctx.fill()
  ctx.stroke()

  // Coral Sofa
  ctx.fillStyle = '#fb7185'
  ctx.strokeStyle = '#1f2937'
  ctx.lineWidth = 2
  drawRoundedRect(ctx, 48, 76, 108, 42, 10)
  ctx.fill()
  ctx.stroke()
  ctx.fillStyle = '#fda4af'
  drawRoundedRect(ctx, 56, 86, 44, 24, 6)
  drawRoundedRect(ctx, 104, 86, 44, 24, 6)
  ctx.fill()

  // Coffee table
  ctx.fillStyle = '#c88c55'
  drawRoundedRect(ctx, 72, 130, 64, 26, 6)
  ctx.fill()
  ctx.stroke()

  // Bookshelf
  ctx.fillStyle = '#a1623b'
  drawRoundedRect(ctx, 186, 60, 72, 26, 4)
  ctx.fill()
  ctx.stroke()

  // Zone label
  ctx.fillStyle = '#78716c'
  ctx.font = '700 10px "Space Mono", monospace'
  ctx.textAlign = 'left'
  ctx.fillText('LOUNGE', 36, 66)

  // 3. Top-Center Glass Meeting Room + Central Shared Memory Vault
  ctx.fillStyle = 'rgba(255, 255, 255, 0.56)'
  ctx.strokeStyle = '#334155'
  ctx.lineWidth = 2.5
  drawRoundedRect(ctx, 312, 46, 336, 148, 12)
  ctx.fill()
  ctx.stroke()

  // Meeting table
  ctx.fillStyle = '#f8fafc'
  ctx.strokeStyle = '#1f2937'
  ctx.lineWidth = 2
  drawRoundedRect(ctx, 386, 78, 188, 68, 22)
  ctx.fill()
  ctx.stroke()

  // Glowing Shared Memory Vault Core at (480, 112)
  const pulseR = 26 + Math.sin(world.elapsed * 3) * 3 + world.vaultPulse * 14
  ctx.fillStyle = `rgba(250, 204, 21, ${0.22 + world.vaultPulse * 0.35})`
  ctx.beginPath()
  ctx.arc(VAULT_POS.x, VAULT_POS.y, pulseR, 0, Math.PI * 2)
  ctx.fill()

  ctx.fillStyle = '#fde047'
  ctx.strokeStyle = '#1f2937'
  ctx.lineWidth = 2.5
  ctx.beginPath()
  ctx.moveTo(VAULT_POS.x, VAULT_POS.y - 20)
  ctx.lineTo(VAULT_POS.x + 20, VAULT_POS.y)
  ctx.lineTo(VAULT_POS.x, VAULT_POS.y + 20)
  ctx.lineTo(VAULT_POS.x - 20, VAULT_POS.y)
  ctx.closePath()
  ctx.fill()
  ctx.stroke()

  ctx.fillStyle = '#1f2937'
  ctx.font = '700 10px "Space Mono", monospace'
  ctx.textAlign = 'center'
  ctx.fillText(`SHARED MEMORY VAULT (${memoryCount})`, VAULT_POS.x, 65)

  // 4. Top-Right Kitchen / Espresso Bar
  ctx.fillStyle = '#f0fdf4'
  ctx.strokeStyle = '#bbf7d0'
  ctx.lineWidth = 2
  drawRoundedRect(ctx, 684, 50, 250, 126, 14)
  ctx.fill()
  ctx.stroke()

  // Wooden counter + Espresso Machine
  ctx.fillStyle = '#c88c55'
  ctx.strokeStyle = '#1f2937'
  ctx.lineWidth = 2
  drawRoundedRect(ctx, 710, 68, 198, 30, 6)
  ctx.fill()
  ctx.stroke()

  ctx.fillStyle = '#475569'
  drawRoundedRect(ctx, 738, 60, 34, 24, 4)
  ctx.fill()
  ctx.stroke()
  // Coffee mug
  ctx.fillStyle = '#ffffff'
  drawRoundedRect(ctx, 810, 74, 14, 12, 3)
  ctx.fill()
  ctx.stroke()

  ctx.fillStyle = '#15803d'
  ctx.font = '700 10px "Space Mono", monospace'
  ctx.textAlign = 'right'
  ctx.fillText('ESPRESSO BAR', 922, 66)

  // 5. Left & Right Work Pod Cream Rugs
  ctx.fillStyle = '#fff9ee'
  ctx.strokeStyle = '#e5d5bc'
  ctx.lineWidth = 2
  drawRoundedRect(ctx, 44, 212, 336, 206, 14)
  ctx.fill()
  ctx.stroke()
  drawRoundedRect(ctx, 580, 212, 336, 206, 14)
  ctx.fill()
  ctx.stroke()

  // 6 Work Desks
  const agents = world.agents
  drawDesk(ctx, agents.agent1.desk.x, agents.agent1.desk.y, agents.agent1.status === 'working', 'AGENT 1')
  drawDesk(ctx, agents.architect.desk.x, agents.architect.desk.y, agents.architect.status === 'working', 'ARCHITECT')
  drawDesk(ctx, agents.pragmatist.desk.x, agents.pragmatist.desk.y, agents.pragmatist.status === 'working', 'PRAGMATIST')
  drawDesk(ctx, agents.critic.desk.x, agents.critic.desk.y, agents.critic.status === 'working', 'CRITIC')
  drawDesk(ctx, agents.agent2.desk.x, agents.agent2.desk.y, agents.agent2.status === 'working', 'AGENT 2')
  drawDesk(ctx, agents.judge.desk.x, agents.judge.desk.y, agents.judge.status === 'working', 'JUDGE')

  // Potted plants for cozy vibe
  drawPlant(ctx, 294, 168)
  drawPlant(ctx, 666, 168)
  drawPlant(ctx, 64, 402)
  drawPlant(ctx, 896, 402)

  // 6. Bottom Courtyard Lawn (Dog Fetch Playground!)
  ctx.fillStyle = '#8fd682'
  ctx.fillRect(0, 438, WORLD_W, WORLD_H - 438)
  ctx.strokeStyle = '#1f2937'
  ctx.lineWidth = 2.5
  ctx.beginPath()
  ctx.moveTo(0, 438)
  ctx.lineTo(WORLD_W, 438)
  ctx.stroke()

  // Stepping stones leading out of office
  ctx.fillStyle = '#e7e5e4'
  ctx.strokeStyle = '#78716c'
  ctx.lineWidth = 1.5
  for (const sx of [452, 480, 508]) {
    drawRoundedRect(ctx, sx - 10, 448, 20, 10, 4)
    ctx.fill()
    ctx.stroke()
  }

  ctx.fillStyle = '#14532d'
  ctx.font = '700 10px "Space Mono", monospace'
  ctx.textAlign = 'left'
  ctx.fillText('COURTYARD LAWN · CLICK ANYWHERE TO THROW BALL FOR BISCUIT', 20, 548)
}

function drawAgentSprite(
  ctx: CanvasRenderingContext2D,
  agent: WorldAgent,
  isSelected: boolean,
  isHovered: boolean,
) {
  const bob = Math.sin(agent.bobPhase) * (agent.status === 'wandering' || agent.status === 'working' ? 3 : 1.2)
  const x = agent.x
  const y = agent.y + bob

  // Selection ring
  if (isSelected || isHovered) {
    ctx.strokeStyle = isSelected ? '#1f2937' : '#3b82f6'
    ctx.lineWidth = 2.5
    ctx.beginPath()
    ctx.ellipse(agent.x, agent.y + 14, 20, 8, 0, 0, Math.PI * 2)
    ctx.stroke()
  }

  // Soft floor shadow
  ctx.fillStyle = 'rgba(31, 41, 55, 0.18)'
  ctx.beginPath()
  ctx.ellipse(agent.x, agent.y + 14, 14, 5, 0, 0, Math.PI * 2)
  ctx.fill()

  // Cute plump rounded character body (duck/blob hybrid)
  ctx.fillStyle = agent.color
  ctx.strokeStyle = '#1f2937'
  ctx.lineWidth = 2.2
  ctx.beginPath()
  ctx.arc(x, y - 2, 15, 0, Math.PI * 2)
  ctx.fill()
  ctx.stroke()

  // Cute feet
  ctx.fillStyle = '#f97316'
  ctx.beginPath()
  ctx.ellipse(x - 6, y + 12, 4.5, 2.5, 0, 0, Math.PI * 2)
  ctx.ellipse(x + 6, y + 12, 4.5, 2.5, 0, 0, Math.PI * 2)
  ctx.fill()

  // Eyes
  const eyeOffset = agent.facing * 2
  ctx.fillStyle = '#1f2937'
  ctx.beginPath()
  ctx.arc(x - 4.5 + eyeOffset, y - 4, 2.2, 0, Math.PI * 2)
  ctx.arc(x + 4.5 + eyeOffset, y - 4, 2.2, 0, Math.PI * 2)
  ctx.fill()

  // Tiny bill/smile
  ctx.fillStyle = '#fb923c'
  ctx.beginPath()
  ctx.ellipse(x + eyeOffset, y + 1.5, 4.2, 2.2, 0, 0, Math.PI * 2)
  ctx.fill()

  // Accessory
  if (agent.accessory === 'headphones') {
    ctx.strokeStyle = '#1f2937'
    ctx.lineWidth = 2.5
    ctx.beginPath()
    ctx.arc(x, y - 4, 16, Math.PI * 1.1, Math.PI * 1.9)
    ctx.stroke()
  } else if (agent.accessory === 'crown') {
    ctx.fillStyle = '#fde047'
    ctx.strokeStyle = '#1f2937'
    ctx.lineWidth = 1.5
    ctx.beginPath()
    ctx.moveTo(x - 7, y - 16)
    ctx.lineTo(x - 4, y - 22)
    ctx.lineTo(x, y - 17)
    ctx.lineTo(x + 4, y - 22)
    ctx.lineTo(x + 7, y - 16)
    ctx.closePath()
    ctx.fill()
    ctx.stroke()
  } else if (agent.accessory === 'glasses' || agent.accessory === 'visor') {
    ctx.strokeStyle = '#1f2937'
    ctx.lineWidth = 1.6
    ctx.strokeRect(x - 9 + eyeOffset, y - 7, 7, 5)
    ctx.strokeRect(x + 2 + eyeOffset, y - 7, 7, 5)
  }

  // Carried memory sheet when active
  if (agent.carryingPacket) {
    ctx.fillStyle = '#ffffff'
    ctx.strokeStyle = '#1f2937'
    ctx.lineWidth = 1.6
    drawRoundedRect(ctx, x + agent.facing * 12, y - 6, 11, 13, 2)
    ctx.fill()
    ctx.stroke()
  }

  // Tina-style floating white rounded status pill
  if (agent.status === 'working' || agent.status === 'completed' || isHovered || isSelected) {
    const label = `${agent.name} · ${agent.pillLabel}`
    ctx.font = '700 10px "Space Grotesk", sans-serif'
    const textW = ctx.measureText(label).width
    const pillW = textW + 16
    const pillX = x - pillW / 2
    const pillY = y - 42

    ctx.fillStyle = isHovered ? '#1f2937' : '#ffffff'
    ctx.strokeStyle = '#1f2937'
    ctx.lineWidth = 1.8
    drawRoundedRect(ctx, pillX, pillY, pillW, 19, 9)
    ctx.fill()
    ctx.stroke()

    ctx.fillStyle = isHovered ? '#ffffff' : '#1f2937'
    ctx.textAlign = 'center'
    ctx.fillText(label, x, pillY + 13)
  }
}

function drawDogAndBall(ctx: CanvasRenderingContext2D, world: OfficeWorld) {
  const { dog, ball } = world
  const hop = Math.abs(Math.sin(dog.bobPhase)) * (dog.state === 'chasing' || dog.state === 'returning' ? 6 : 2)
  const x = dog.x
  const y = dog.y - hop

  // Shadow
  ctx.fillStyle = 'rgba(20, 83, 45, 0.22)'
  ctx.beginPath()
  ctx.ellipse(dog.x, dog.y + 10, 15, 5, 0, 0, Math.PI * 2)
  ctx.fill()

  // Wagging tail
  const tailWag = Math.sin(world.elapsed * 14) * 5
  ctx.strokeStyle = '#b45309'
  ctx.lineWidth = 4
  ctx.lineCap = 'round'
  ctx.beginPath()
  ctx.moveTo(x - dog.facing * 12, y - 2)
  ctx.lineTo(x - dog.facing * 20, y - 10 + tailWag * 0.4)
  ctx.stroke()

  // Golden retriever body
  ctx.fillStyle = '#f59e0b'
  ctx.strokeStyle = '#1f2937'
  ctx.lineWidth = 2
  drawRoundedRect(ctx, x - 14, y - 8, 28, 16, 8)
  ctx.fill()
  ctx.stroke()

  // Head
  const hx = x + dog.facing * 12
  const hy = y - 10
  ctx.fillStyle = '#fbbf24'
  ctx.beginPath()
  ctx.arc(hx, hy, 10, 0, Math.PI * 2)
  ctx.fill()
  ctx.stroke()

  // Floppy ear
  ctx.fillStyle = '#b45309'
  ctx.beginPath()
  ctx.ellipse(hx - dog.facing * 5, hy + 2, 4, 6, 0.2, 0, Math.PI * 2)
  ctx.fill()

  // Eye & nose
  ctx.fillStyle = '#1f2937'
  ctx.beginPath()
  ctx.arc(hx + dog.facing * 3, hy - 2, 1.8, 0, Math.PI * 2)
  ctx.arc(hx + dog.facing * 8, hy + 1, 2.2, 0, Math.PI * 2)
  ctx.fill()

  // Red collar
  ctx.strokeStyle = '#ef4444'
  ctx.lineWidth = 3
  ctx.beginPath()
  ctx.moveTo(x + dog.facing * 5, y - 5)
  ctx.lineTo(x + dog.facing * 9, y + 3)
  ctx.stroke()

  // Dog bubble
  if (dog.bubble) {
    ctx.font = '700 10px "Space Grotesk", sans-serif'
    const tw = ctx.measureText(dog.bubble).width + 14
    ctx.fillStyle = '#ffffff'
    ctx.strokeStyle = '#1f2937'
    ctx.lineWidth = 1.6
    drawRoundedRect(ctx, x - tw / 2, y - 40, tw, 18, 9)
    ctx.fill()
    ctx.stroke()
    ctx.fillStyle = '#1f2937'
    ctx.textAlign = 'center'
    ctx.fillText(dog.bubble, x, y - 28)
  }

  // Tennis ball
  if (ball.active) {
    ctx.fillStyle = '#d9f99d'
    ctx.strokeStyle = '#1f2937'
    ctx.lineWidth = 1.8
    ctx.beginPath()
    ctx.arc(ball.x, ball.y, 6, 0, Math.PI * 2)
    ctx.fill()
    ctx.stroke()
  }
}

function drawMemoryPackets(ctx: CanvasRenderingContext2D, world: OfficeWorld) {
  for (const p of world.packets) {
    const t = p.progress
    const x = p.from.x + (p.to.x - p.from.x) * t
    const y = p.from.y + (p.to.y - p.from.y) * t - Math.sin(t * Math.PI) * 28

    ctx.fillStyle = p.color
    ctx.strokeStyle = '#1f2937'
    ctx.lineWidth = 1.8
    drawRoundedRect(ctx, x - 9, y - 7, 18, 14, 4)
    ctx.fill()
    ctx.stroke()
  }
}

export function AgentOfficeCanvas({
  worldRef,
  selectedAgentId,
  memoryCount,
  onSelectAgent,
  onThrowBallAt,
}: AgentOfficeCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const [hoveredAgent, setHoveredAgent] = useState<AgentId | null>(null)

  useEffect(() => {
    let rafId = 0
    let lastTime = performance.now()

    function render(now: number) {
      const dt = (now - lastTime) / 1000
      lastTime = now
      const world = worldRef.current
      stepWorld(world, dt)

      const canvas = canvasRef.current
      if (canvas) {
        const ctx = canvas.getContext('2d')
        if (ctx) {
          const dpr = window.devicePixelRatio || 1
          const targetW = Math.round(WORLD_W * dpr)
          const targetH = Math.round(WORLD_H * dpr)
          if (canvas.width !== targetW || canvas.height !== targetH) {
            canvas.width = targetW
            canvas.height = targetH
          }
          ctx.save()
          ctx.scale(dpr, dpr)
          drawOfficeEnvironment(ctx, world, memoryCount)
          drawMemoryPackets(ctx, world)
          const sortedAgents = Object.values(world.agents).sort((a, b) => a.y - b.y)
          for (const agent of sortedAgents) {
            drawAgentSprite(ctx, agent, selectedAgentId === agent.id, hoveredAgent === agent.id)
          }
          drawDogAndBall(ctx, world)
          ctx.restore()
        }
      }

      rafId = window.requestAnimationFrame(render)
    }

    rafId = window.requestAnimationFrame(render)
    return () => window.cancelAnimationFrame(rafId)
  }, [worldRef, selectedAgentId, hoveredAgent, memoryCount])

  function getWorldCoords(e: React.MouseEvent<HTMLCanvasElement>) {
    const rect = e.currentTarget.getBoundingClientRect()
    return {
      x: ((e.clientX - rect.left) / rect.width) * WORLD_W,
      y: ((e.clientY - rect.top) / rect.height) * WORLD_H,
    }
  }

  function handlePointerMove(e: React.MouseEvent<HTMLCanvasElement>) {
    const pt = getWorldCoords(e)
    const hit = hitTestAgent(worldRef.current, pt.x, pt.y)
    setHoveredAgent(hit)
  }

  function handleClick(e: React.MouseEvent<HTMLCanvasElement>) {
    const pt = getWorldCoords(e)
    const hit = hitTestAgent(worldRef.current, pt.x, pt.y)
    if (hit) {
      onSelectAgent(hit)
      return
    }
    if (pt.y >= 438) {
      onThrowBallAt(pt.x, pt.y)
    }
  }

  return (
    <div className="canvas-frame">
      <canvas
        ref={canvasRef}
        className="office-canvas"
        style={{ cursor: hoveredAgent ? 'pointer' : 'crosshair' }}
        onMouseMove={handlePointerMove}
        onMouseLeave={() => setHoveredAgent(null)}
        onClick={handleClick}
        aria-label="ProDucktive living AI agent office canvas"
      />
    </div>
  )
}
