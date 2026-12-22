import type { WorldAgent } from '../world/types'

interface AgentInspectorProps {
  agent: WorldAgent
  onClose: () => void
}

export function AgentInspector({ agent, onClose }: AgentInspectorProps) {
  return (
    <aside className="side-card" aria-label={`Inspector for ${agent.name}`}>
      <div className="side-card-head">
        <div className="agent-id-row">
          <span className="agent-swatch" style={{ backgroundColor: agent.color }} />
          <div>
            <h3 className="side-title">{agent.name}</h3>
            <span className="side-sub">{agent.role}</span>
          </div>
        </div>
        <button type="button" className="btn-icon" onClick={onClose} aria-label="Close inspector">
          ✕
        </button>
      </div>

      <div className="status-row">
        <span className={`badge badge-${agent.status}`}>{agent.pillLabel.toUpperCase()}</span>
        <span className="status-note">
          {agent.status === 'idle' || agent.status === 'wandering' ? agent.idleActivity : 'Connected to Shared Vault'}
        </span>
      </div>

      <div className="detail-block">
        <div className="detail-label">TASK</div>
        <p className="detail-text">{agent.currentTask}</p>
      </div>

      <div className="detail-block">
        <div className="detail-label">LATEST RESULT</div>
        <p className="detail-text result-box">{agent.lastResult}</p>
      </div>

      <div className="detail-block">
        <div className="detail-label">CURRENT ACTIVITY</div>
        <ul className="activity-feed">
          {agent.activities.map((a, i) => (
            <li key={`${a.time}-${i}`}>
              <span className="act-time">{a.time}</span>
              <span>{a.text}</span>
            </li>
          ))}
        </ul>
      </div>
    </aside>
  )
}
