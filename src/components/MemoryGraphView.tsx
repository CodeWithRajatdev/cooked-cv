import type { MemoryItem } from '../world/types'

interface MemoryGraphViewProps {
  userId: string
  memories: MemoryItem[]
}

export function MemoryGraphView({ userId, memories }: MemoryGraphViewProps) {
  const shown = memories.slice(0, 8)
  const cx = 360
  const cy = 190
  const r = 135

  return (
    <section className="graph-card">
      <div className="arena-bar">
        <span>LIVE MEMORY GRAPH · {shown.length + 1} NODES</span>
        <span>USER → SHARED VAULT FACTS</span>
      </div>
      <svg viewBox="0 0 720 380" className="graph-svg" aria-label="Shared memory graph">
        {shown.map((m, idx) => {
          const angle = (idx / Math.max(1, shown.length)) * Math.PI * 2 - Math.PI / 2
          const nx = cx + Math.cos(angle) * r * 1.45
          const ny = cy + Math.sin(angle) * r
          return (
            <g key={m.id}>
              <line x1={cx} y1={cy} x2={nx} y2={ny} stroke="#111827" strokeWidth="2" strokeDasharray="4 4" />
              <rect x={nx - 78} y={ny - 22} width="156" height="44" rx="8" fill="#ffffff" stroke="#111827" strokeWidth="2" />
              <text x={nx} y={ny - 6} textAnchor="middle" fontSize="9" fontFamily="Space Mono, monospace" fontWeight="700" fill="#0f766e">
                {(m.category || 'general').toUpperCase()} · {m.source_agent || 'agent1'}
              </text>
              <text x={nx} y={ny + 10} textAnchor="middle" fontSize="10" fontFamily="Space Grotesk, sans-serif" fontWeight="700" fill="#111827">
                {m.fact.length > 24 ? `${m.fact.slice(0, 23)}…` : m.fact}
              </text>
            </g>
          )
        })}

        {/* Central User / Vault Hub Node */}
        <circle cx={cx} cy={cy} r="44" fill="#fde047" stroke="#111827" strokeWidth="2.5" />
        <text x={cx} y={cy - 4} textAnchor="middle" fontSize="11" fontFamily="Space Grotesk, sans-serif" fontWeight="700" fill="#111827">
          VAULT
        </text>
        <text x={cx} y={cy + 12} textAnchor="middle" fontSize="9" fontFamily="Space Mono, monospace" fill="#111827">
          {userId.slice(0, 12)}
        </text>
      </svg>
    </section>
  )
}
