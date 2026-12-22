import { ISLAND_PALETTES } from '../game/demoData'
import type { BossId } from '../game/types'

interface FloatingIslandProps {
  bossId: BossId
  compact?: boolean
}

export function FloatingIsland({ bossId, compact = false }: FloatingIslandProps) {
  const p = ISLAND_PALETTES[bossId]
  return (
    <svg
      viewBox="0 0 360 220"
      className={`island-svg ${compact ? 'island-compact' : ''}`}
      aria-hidden="true"
    >
      {/* Floating origami summit beacon */}
      <polygon points="180,8 194,32 166,32" fill={p.beacon} />
      <polygon points="180,8 194,32 180,28" fill="#000" fillOpacity="0.12" />

      {/* Detached hovering low-poly pebbles */}
      <polygon points="48,132 62,124 70,136 56,144" fill="#7D8A99" />
      <polygon points="56,144 70,136 62,152" fill="#56616E" />
      <polygon points="298,118 314,112 320,126 304,132" fill="#7D8A99" />
      <polygon points="304,132 320,126 310,140" fill="#56616E" />

      {/* Low-poly geometric spires / scenery on top of island */}
      <polygon points="96,86 112,48 126,86" fill={p.spire} />
      <polygon points="112,48 126,86 116,86" fill="#000" fillOpacity="0.14" />
      <polygon points="236,88 254,54 270,88" fill={p.spire} />
      <polygon points="254,54 270,88 258,88" fill="#000" fillOpacity="0.14" />

      {/* Island top deck (faceted isometric diamond) */}
      <polygon points="180,68 312,102 180,136 48,102" fill={p.top} />
      <polygon points="180,68 312,102 180,104" fill="#FFF" fillOpacity="0.18" />

      {/* Island mid-ledge sides */}
      <polygon points="48,102 180,136 180,152 62,118" fill={p.left} />
      <polygon points="312,102 180,136 180,152 298,118" fill={p.right} />

      {/* Tapered slate-gray rocky underside */}
      <polygon points="62,118 180,152 134,192 92,160" fill="#7D8A99" />
      <polygon points="180,152 298,118 262,164 218,190" fill="#56616E" />
      <polygon points="134,192 180,152 218,190 180,214" fill="#687584" />
      <polygon points="180,152 218,190 180,214" fill="#47515E" />
    </svg>
  )
}
