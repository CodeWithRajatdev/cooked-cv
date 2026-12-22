import type { DuckAgentInfo } from '../game/types'

interface InspectorCardProps {
  duck: DuckAgentInfo
  onClose: () => void
  onSpeak: (line: string) => void
}

export function InspectorCard({ duck, onClose, onSpeak }: InspectorCardProps) {
  return (
    <aside className="inspector-card" aria-label={`Inspector for ${duck.name}`}>
      <div className="inspector-head">
        <div className="inspector-title-row">
          <img src={duck.spriteUrl} alt={duck.name} className="inspector-avatar" />
          <div>
            <div className="inspector-name">{duck.name}</div>
            <div className="inspector-station">
              {duck.station} · <span className={`state-pill state-${duck.state.toLowerCase()}`}>{duck.state}</span>
            </div>
          </div>
        </div>
        <button type="button" className="btn-ghost" onClick={onClose} aria-label="Close inspector">
          ✕
        </button>
      </div>

      <p className="inspector-status">{duck.statusText}</p>

      <div className="inspector-meta">
        {duck.lastScore !== null && <span>Last Match Score: <strong>{duck.lastScore}%</strong></span>}
        {duck.lastRoast && (
          <button type="button" className="btn-link-soft" onClick={() => onSpeak(duck.lastRoast!)}>
            🔊 Replay Boss Roast
          </button>
        )}
      </div>
    </aside>
  )
}
