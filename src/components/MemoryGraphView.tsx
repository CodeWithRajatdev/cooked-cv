import type { MemoryItem } from '../world/types'

interface MemoryGraphViewProps {
  userId: string
  memories: MemoryItem[]
}

export function MemoryGraphView({ userId, memories }: MemoryGraphViewProps) {
  // Group facts by category to match Screenshot 4: Yellow User Hub -> Green Category Circles -> White Fact Cards
  const grouped = new Map<string, MemoryItem[]>()
  for (const m of memories.slice(0, 12)) {
    const cat = (m.category || 'GENERAL').toUpperCase()
    const list = grouped.get(cat) ?? []
    list.push(m)
    grouped.set(cat, list)
  }

  const categories = Array.from(grouped.entries())
  const cx = 420
  const cy = 245
  const catRadius = 115
  const factRadius = 215

  return (
    <section className="graph-card">
      <div className="arena-bar">
        <span>LIVE MEMORY GRAPH · {categories.length} CATEGORIES · {memories.length} FACTS</span>
        <span>USER → CATEGORY → MEMORY FACT</span>
      </div>
      <svg viewBox="0 0 840 490" className="graph-svg graph-dotted" aria-label="Hierarchical memory graph">
        {/* Render Category nodes + connected Fact cards */}
        {categories.map(([cat, items], idx) => {
          const angle = (idx / Math.max(1, categories.length)) * Math.PI * 2 - Math.PI / 2
          const catX = cx + Math.cos(angle) * catRadius * 1.15
          const catY = cy + Math.sin(angle) * catRadius

          return (
            <g key={cat}>
              {/* Solid black spoke: User -> Category */}
              <line x1={cx} y1={cy} x2={catX} y2={catY} stroke="#111827" strokeWidth="2.4" />

              {/* Dashed lines + White rounded Fact cards with hard black shadow */}
              {items.slice(0, 2).map((item, fIdx) => {
                const spread = items.length > 1 ? (fIdx - 0.5) * 0.36 : 0
                const fAngle = angle + spread
                const fx = cx + Math.cos(fAngle) * factRadius * 1.25
                const fy = cy + Math.sin(fAngle) * factRadius * 0.92
                const label = item.fact.length > 26 ? `${item.fact.slice(0, 25)}…` : item.fact
                return (
                  <g key={item.id}>
                    <line
                      x1={catX}
                      y1={catY}
                      x2={fx}
                      y2={fy}
                      stroke="#111827"
                      strokeWidth="2"
                      strokeDasharray="5 4"
                    />
                    <rect x={fx - 94} y={fy - 14} width="192" height="34" rx="8" fill="#111827" />
                    <rect
                      x={fx - 97}
                      y={fy - 17}
                      width="192"
                      height="34"
                      rx="8"
                      fill="#ffffff"
                      stroke="#111827"
                      strokeWidth="2.2"
                    />
                    <text
                      x={fx - 1}
                      y={fy + 4}
                      textAnchor="middle"
                      fontSize="11"
                      fontFamily="Space Grotesk, sans-serif"
                      fontWeight="700"
                      fill="#111827"
                    >
                      {label}
                    </text>
                  </g>
                )
              })}

              {/* Green Category circle with hard offset shadow */}
              <circle cx={catX + 2} cy={catY + 3} r="28" fill="#111827" />
              <circle cx={catX} cy={catY} r="28" fill="#4ade80" stroke="#111827" strokeWidth="2.4" />
              <text
                x={catX}
                y={catY + 4}
                textAnchor="middle"
                fontSize="8.5"
                fontFamily="Space Mono, monospace"
                fontWeight="700"
                fill="#111827"
              >
                {cat.slice(0, 10)}
              </text>
            </g>
          )
        })}

        {/* Central Yellow User Hub Circle with hard offset shadow */}
        <circle cx={cx + 3} cy={cy + 4} r="42" fill="#111827" />
        <circle cx={cx} cy={cy} r="42" fill="#fde047" stroke="#111827" strokeWidth="2.8" />
        <text
          x={cx}
          y={cy + 4}
          textAnchor="middle"
          fontSize="10.5"
          fontFamily="Space Mono, monospace"
          fontWeight="700"
          fill="#111827"
        >
          {userId}
        </text>
      </svg>
    </section>
  )
}
