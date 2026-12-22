import { useState } from 'react'
import type { MemoryItem } from '../world/types'

interface VaultPanelProps {
  userId: string
  memories: MemoryItem[]
  isLive: boolean
  onRefresh: () => void
  onQuickLearn: (fact: string) => void
}

export function VaultPanel({ userId, memories, isLive, onRefresh, onQuickLearn }: VaultPanelProps) {
  const [draft, setDraft] = useState('')

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!draft.trim()) return
    onQuickLearn(draft.trim())
    setDraft('')
  }

  return (
    <aside className="side-card" aria-label="Shared Memory Vault">
      <div className="side-card-head">
        <div>
          <h3 className="side-title">Shared Memory Vault</h3>
          <span className="side-sub">
            {userId} · {isLive ? 'LIVE SYNC' : 'LOCAL VAULT'}
          </span>
        </div>
        <button type="button" className="btn-mini" onClick={onRefresh}>
          ↻ Sync
        </button>
      </div>

      <form className="vault-add" onSubmit={handleSubmit}>
        <input
          type="text"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Add a fact all agents should know..."
          maxLength={200}
        />
        <button type="submit" className="btn-mini btn-mint" disabled={!draft.trim()}>
          + Save
        </button>
      </form>

      {memories.length === 0 ? (
        <p className="empty-vault">
          Vault is empty. Hit <strong>▶ Sample Flow</strong> or tell Agent 1 something — Agent 2 will know immediately.
        </p>
      ) : (
        <ul className="vault-list">
          {memories.slice(0, 12).map((m) => (
            <li key={m.id} className="vault-item">
              <div className="vault-tags">
                <span className="tag-cat">{m.category || 'general'}</span>
                <span className="tag-src">{m.source_agent || 'agent1'}</span>
              </div>
              <p className="vault-fact">{m.fact}</p>
            </li>
          ))}
        </ul>
      )}
    </aside>
  )
}
