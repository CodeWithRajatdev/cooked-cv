import { useEffect, useRef, useState } from 'react'
import type { CouncilResult } from '../api/vault'

interface CouncilViewProps {
  busy: boolean
  lastResult: CouncilResult | null
  onAskCouncil: (question: string) => Promise<void>
}

interface FighterDuck {
  id: 'architect' | 'pragmatist' | 'critic'
  name: string
  color: string
  badgeBg: string
  homeX: number
  homeY: number
  x: number
  y: number
  vx: number
  vy: number
  shout: string
}

const SHOUTS: Record<FighterDuck['id'], string[]> = {
  architect: ['SCALE IT!', 'CLEAN BUS!', 'MODULAR!', 'SCHEMA FIRST!'],
  pragmatist: ['SHIP NOW!', 'KEEP IT LEAN!', 'CUT SCOPE!', 'DEMO FIRST!'],
  critic: ['EDGE CASE!', 'WHAT IF 503?', 'RACE COND!', 'TEST IT!'],
}

export function CouncilView({ busy, lastResult, onAskCouncil }: CouncilViewProps) {
  const [question, setQuestion] = useState('')
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const busyRef = useRef(busy)
  const hasVerdictRef = useRef(Boolean(lastResult))

  useEffect(() => {
    busyRef.current = busy
    hasVerdictRef.current = Boolean(lastResult)
  }, [busy, lastResult])

  useEffect(() => {
    const fighters: FighterDuck[] = [
      { id: 'architect', name: 'ARCHITECT', color: '#fde047', badgeBg: '#fde047', homeX: 170, homeY: 165, x: 170, y: 165, vx: 0, vy: 0, shout: 'CLEAN BUS!' },
      { id: 'pragmatist', name: 'PRAGMATIST', color: '#86efac', badgeBg: '#86efac', homeX: 380, homeY: 185, x: 380, y: 185, vx: 0, vy: 0, shout: 'SHIP NOW!' },
      { id: 'critic', name: 'CRITIC', color: '#f472b6', badgeBg: '#f472b6', homeX: 590, homeY: 165, x: 590, y: 165, vx: 0, vy: 0, shout: 'EDGE CASE!' },
    ]
    const sparks: Array<{ x: number; y: number; vx: number; vy: number; life: number; color: string }> = []
    let t = 0
    let shoutTimer = 0
    let rafId = 0

    function drawDuck(
      ctx: CanvasRenderingContext2D,
      x: number,
      y: number,
      color: string,
      label: string,
      shout: string | null,
      facing: 1 | -1,
      flapping: boolean,
      isJudge = false,
    ) {
      // Shadow
      ctx.fillStyle = 'rgba(17,24,39,0.16)'
      ctx.beginPath()
      ctx.ellipse(x, y + 22, 20, 6, 0, 0, Math.PI * 2)
      ctx.fill()

      // Flapping wings during fight (gentle readable pace)
      const wingAngle = flapping ? Math.sin(t * 11) * 11 : 0
      ctx.fillStyle = color
      ctx.strokeStyle = '#111827'
      ctx.lineWidth = 2.2
      ctx.beginPath()
      ctx.ellipse(x - 18, y + 2 - wingAngle * 0.4, 9, 5, -0.4, 0, Math.PI * 2)
      ctx.ellipse(x + 18, y + 2 + wingAngle * 0.4, 9, 5, 0.4, 0, Math.PI * 2)
      ctx.fill()
      ctx.stroke()

      // Plump body
      ctx.beginPath()
      ctx.arc(x, y + 2, 18, 0, Math.PI * 2)
      ctx.fill()
      ctx.stroke()

      // Angry eyebrows when debating/fighting
      ctx.fillStyle = '#111827'
      ctx.beginPath()
      ctx.arc(x - 5 + facing * 2, y - 3, 2.4, 0, Math.PI * 2)
      ctx.arc(x + 5 + facing * 2, y - 3, 2.4, 0, Math.PI * 2)
      ctx.fill()

      if (flapping && !isJudge) {
        ctx.strokeStyle = '#111827'
        ctx.lineWidth = 2.2
        ctx.beginPath()
        ctx.moveTo(x - 9, y - 9)
        ctx.lineTo(x - 2, y - 6)
        ctx.moveTo(x + 9, y - 9)
        ctx.lineTo(x + 2, y - 6)
        ctx.stroke()
      }

      // Bill
      ctx.fillStyle = '#fb923c'
      ctx.strokeStyle = '#111827'
      ctx.lineWidth = 1.8
      ctx.beginPath()
      ctx.ellipse(x + facing * 2, y + 4, 6, 3.2, 0, 0, Math.PI * 2)
      ctx.fill()
      ctx.stroke()

      // Judge crown + gavel
      if (isJudge) {
        ctx.fillStyle = '#fde047'
        ctx.beginPath()
        ctx.moveTo(x - 9, y - 16)
        ctx.lineTo(x - 5, y - 24)
        ctx.lineTo(x, y - 18)
        ctx.lineTo(x + 5, y - 24)
        ctx.lineTo(x + 9, y - 16)
        ctx.closePath()
        ctx.fill()
        ctx.stroke()
      }

      // Nameplate
      ctx.font = '700 10px "Space Mono", monospace'
      const w = ctx.measureText(label).width + 12
      ctx.fillStyle = '#ffffff'
      ctx.strokeStyle = '#111827'
      ctx.lineWidth = 1.6
      ctx.beginPath()
      ctx.roundRect(x - w / 2, y + 26, w, 17, 5)
      ctx.fill()
      ctx.stroke()
      ctx.fillStyle = '#111827'
      ctx.textAlign = 'center'
      ctx.fillText(label, x, y + 38)

      // Shout bubble
      if (shout) {
        ctx.font = '700 10px "Space Grotesk", sans-serif'
        const sw = ctx.measureText(shout).width + 14
        ctx.fillStyle = '#111827'
        ctx.beginPath()
        ctx.roundRect(x - sw / 2, y - 42, sw, 19, 8)
        ctx.fill()
        ctx.fillStyle = '#fde047'
        ctx.fillText(shout, x, y - 29)
      }
    }

    function frame() {
      t += 0.016
      shoutTimer += 0.016
      const fighting = busyRef.current || !hasVerdictRef.current

      if (shoutTimer > 2.6) {
        shoutTimer = 0
        for (const f of fighters) {
          const list = SHOUTS[f.id]
          f.shout = list[Math.floor(Math.random() * list.length)]
        }
      }

      const canvas = canvasRef.current
      if (canvas) {
        const ctx = canvas.getContext('2d')
        if (ctx) {
          const W = 760
          const H = 240
          const dpr = window.devicePixelRatio || 1
          if (canvas.width !== W * dpr || canvas.height !== H * dpr) {
            canvas.width = W * dpr
            canvas.height = H * dpr
          }
          ctx.save()
          ctx.scale(dpr, dpr)

          // Warm arena floor
          ctx.fillStyle = '#fff9ee'
          ctx.fillRect(0, 0, W, H)

          // Debate ring oval
          ctx.fillStyle = '#fef3c7'
          ctx.strokeStyle = '#111827'
          ctx.lineWidth = 2.5
          ctx.beginPath()
          ctx.ellipse(380, 162, 260, 56, 0, 0, Math.PI * 2)
          ctx.fill()
          ctx.stroke()

          // Judge podium top center
          ctx.fillStyle = '#93c5fd'
          ctx.beginPath()
          ctx.roundRect(326, 20, 108, 42, 10)
          ctx.fill()
          ctx.stroke()

          // Move 3 fighting ducks smoothly and slowly so shout bubbles are easy to read
          const speed = busyRef.current ? 1.15 : 0.42
          fighters.forEach((f, idx) => {
            const angle = t * speed + idx * ((Math.PI * 2) / 3)
            const radiusX = busyRef.current ? 115 : 175
            const radiusY = busyRef.current ? 24 : 18
            const targetX = 380 + Math.cos(angle) * radiusX
            const targetY = 162 + Math.sin(angle) * radiusY
            f.x += (targetX - f.x) * 0.06
            f.y += (targetY - f.y) * 0.06

            if (busyRef.current && Math.random() < 0.25) {
              sparks.push({
                x: 380 + (Math.random() * 80 - 40),
                y: 150 + (Math.random() * 30 - 15),
                vx: (Math.random() - 0.5) * 4,
                vy: -1.5 - Math.random() * 2.5,
                life: 1,
                color: f.color,
              })
            }
          })

          // Draw clash sparks
          for (const s of sparks) {
            s.x += s.vx
            s.y += s.vy
            s.life -= 0.04
            if (s.life > 0) {
              ctx.fillStyle = s.color
              ctx.globalAlpha = s.life
              ctx.fillRect(s.x, s.y, 6, 6)
              ctx.globalAlpha = 1
            }
          }
          while (sparks.length > 0 && sparks[0].life <= 0) sparks.shift()

          // Draw Judge Duck at podium
          drawDuck(
            ctx,
            380,
            48,
            '#60a5fa',
            'JUDGE',
            busyRef.current ? 'ORDER!! 🔨' : hasVerdictRef.current ? 'VERDICT IN! ⚖️' : 'DEBATE RING',
            1,
            busyRef.current,
            true,
          )

          // Draw 3 Fighting Ducks sorted by Y
          const sorted = [...fighters].sort((a, b) => a.y - b.y)
          for (const f of sorted) {
            const facing: 1 | -1 = f.x < 380 ? 1 : -1
            drawDuck(ctx, f.x, f.y, f.color, f.name, fighting ? f.shout : 'AGREED', facing, fighting)
          }

          ctx.restore()
        }
      }
      rafId = window.requestAnimationFrame(frame)
    }

    rafId = window.requestAnimationFrame(frame)
    return () => window.cancelAnimationFrame(rafId)
  }, [])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!question.trim() || busy) return
    const q = question.trim()
    setQuestion('')
    await onAskCouncil(q)
  }

  return (
    <section className="council-stage">
      <div className="council-hero">
        <span className="council-asterisk" aria-hidden="true">
          ✳
        </span>
        <h2>Council</h2>
      </div>

      {/* Exact neo-brutalist prompt box matching Screenshot 2 */}
      <form className="council-box" onSubmit={handleSubmit}>
        <textarea
          rows={3}
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder="Ask the council anything... (watch the 3 ducks fight it out!)"
          disabled={busy}
        />
        <div className="council-box-foot">
          <div className="council-role-pills">
            <span className="c-pill pill-yellow">ARCHITECT</span>
            <span className="c-pill pill-green">PRAGMATIST</span>
            <span className="c-pill pill-pink">CRITIC</span>
            <span className="c-pill pill-blue">+ JUDGE</span>
          </div>
          <div className="council-ask-right">
            <span className="model-tag">Llama 3.3 70B</span>
            <button type="submit" className="btn-brutal btn-pink" disabled={busy || !question.trim()}>
              {busy ? '⚡ FIGHTING...' : '⚡ ASK'}
            </button>
          </div>
        </div>
      </form>

      {/* Live 3+ Ducks Fighting/Debating Arena */}
      <div className="council-arena-card">
        <div className="arena-bar">
          <span>DUCK DEBATE ARENA · 3 AGENTS + JUDGE</span>
          <span>{busy ? '⚔️ LIVE ARGUMENT IN PROGRESS' : 'READY FOR PROMPT'}</span>
        </div>
        <canvas ref={canvasRef} className="council-canvas" aria-label="3 ducks fighting and debating with Judge duck" />
      </div>

      {lastResult && (
        <div className="council-results">
          <div className="verdict-card">
            <span className="c-pill pill-blue">⚖️ JUDGE VERDICT</span>
            <p>{lastResult.judge}</p>
          </div>
          <div className="council-three">
            <div className="opinion-card op-yellow">
              <span className="c-pill pill-yellow">ARCHITECT</span>
              <p>{lastResult.architect}</p>
            </div>
            <div className="opinion-card op-green">
              <span className="c-pill pill-green">PRAGMATIST</span>
              <p>{lastResult.pragmatist}</p>
            </div>
            <div className="opinion-card op-pink">
              <span className="c-pill pill-pink">CRITIC</span>
              <p>{lastResult.critic}</p>
            </div>
          </div>
        </div>
      )}
    </section>
  )
}
