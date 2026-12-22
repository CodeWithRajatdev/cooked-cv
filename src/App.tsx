import { useCallback, useEffect, useRef, useState } from 'react'
import { fetchVaultMemories, runVaultCouncil, sendVaultChat } from './api/vault'
import { AgentInspector } from './components/AgentInspector'
import { AgentOfficeCanvas } from './components/AgentOfficeCanvas'
import { VaultPanel } from './components/VaultPanel'
import {
  getBgmMuted,
  getBgmTrack,
  getMuted,
  playSfx,
  setBgmMuted,
  setMuted,
  startBgm,
  unlockAudio,
} from './game/audio'
import {
  createInitialWorld,
  setAgentCompleted,
  setAgentWorking,
  spawnMemoryPacket,
  throwFetchBall,
  VAULT_POS,
} from './world/simulation'
import type { AgentId, BgmTrack, MemoryItem, OfficeWorld } from './world/types'

type DispatchMode = 'agent1' | 'agent2' | 'council'

const TRACKS: Array<{ id: BgmTrack; label: string }> = [
  { id: 'lofi', label: 'Lo-Fi' },
  { id: 'rush', label: 'Rush' },
  { id: 'funk', label: 'Funk' },
]

function getOrCreateUserId(): string {
  const key = 'producktive_user_id'
  const existing = window.localStorage.getItem(key)
  if (existing) return existing
  const created = `user-${Math.random().toString(16).slice(2, 10)}`
  window.localStorage.setItem(key, created)
  return created
}

export default function App() {
  const [userId] = useState<string>(() => getOrCreateUserId())
  const worldRef = useRef<OfficeWorld>(createInitialWorld())
  const [selectedAgentId, setSelectedAgentId] = useState<AgentId | null>('agent1')
  const [inspectedAgent, setInspectedAgent] = useState(() => createInitialWorld().agents.agent1)
  const [memories, setMemories] = useState<MemoryItem[]>([])
  const [vaultLive, setVaultLive] = useState(true)
  const [mode, setMode] = useState<DispatchMode>('agent1')
  const [prompt, setPrompt] = useState('')
  const [busy, setBusy] = useState(false)
  const [paused, setPaused] = useState(false)
  const [muted, setMutedState] = useState(getMuted())
  const [bgmMuted, setBgmMutedState] = useState(getBgmMuted())
  const [track, setTrackState] = useState<BgmTrack>(getBgmTrack())

  const refreshUi = useCallback(
    (nextId?: AgentId | null) => {
      const targetId = nextId === undefined ? selectedAgentId : nextId
      if (targetId) {
        const a = worldRef.current.agents[targetId]
        setInspectedAgent({ ...a, activities: [...a.activities] })
      }
    },
    [selectedAgentId],
  )

  const syncVault = useCallback(async () => {
    const res = await fetchVaultMemories(userId)
    setVaultLive(res.live)
    if (res.live) setMemories(res.memories)
  }, [userId])

  useEffect(() => {
    let active = true
    fetchVaultMemories(userId).then((res) => {
      if (!active) return
      setVaultLive(res.live)
      if (res.live) setMemories(res.memories)
    })
    return () => {
      active = false
    }
  }, [userId])

  useEffect(() => {
    const timer = window.setInterval(() => refreshUi(), 450)
    return () => window.clearInterval(timer)
  }, [refreshUi])

  function handleSelectTrack(next: BgmTrack) {
    unlockAudio()
    setTrackState(next)
    if (bgmMuted) {
      setBgmMuted(false)
      setBgmMutedState(false)
    }
    startBgm(next)
  }

  function handleToggleBgm() {
    unlockAudio()
    const next = !bgmMuted
    setBgmMuted(next)
    setBgmMutedState(next)
  }

  function handleToggleMute() {
    const next = !muted
    setMuted(next)
    setMutedState(next)
  }

  function handleTogglePause() {
    const next = !paused
    worldRef.current.paused = next
    setPaused(next)
  }

  function handleThrowBall(x?: number, y?: number) {
    unlockAudio()
    playSfx('bark')
    const tx = x ?? 180 + Math.random() * 600
    const ty = y ?? 468 + Math.random() * 48
    throwFetchBall(worldRef.current, tx, ty)
    refreshUi()
  }

  const runChatTask = useCallback(
    async (agent: 'agent1' | 'agent2', message: string) => {
      unlockAudio()
      startBgm('lofi')
      setBusy(true)
      setSelectedAgentId(agent)
      const world = worldRef.current
      const agentObj = world.agents[agent]

      setAgentWorking(
        world,
        agent,
        agent === 'agent1' ? `Listening & extracting memory: "${message}"` : `Querying Shared Vault for: "${message}"`,
        agent === 'agent1' ? 'Learning' : 'Recalling',
      )
      playSfx('packet')
      if (agent === 'agent2') {
        spawnMemoryPacket(world, VAULT_POS, agentObj.desk, '#a78bfa', 'Recall')
      }
      refreshUi()

      const result = await sendVaultChat(userId, agent, message, memories)
      setVaultLive(result.live)

      if (agent === 'agent1') {
        spawnMemoryPacket(world, agentObj.desk, VAULT_POS, '#fb923c', 'Saved')
        if (result.learnedFacts.length > 0) {
          const added: MemoryItem[] = result.learnedFacts.map((fact, idx) => ({
            id: `local-${Date.now()}-${idx}`,
            user_id: userId,
            fact,
            category: 'general',
            source_agent: 'agent1',
            created_at: new Date().toISOString(),
          }))
          setMemories((prev) => [...added, ...prev])
        }
      }

      setAgentCompleted(
        world,
        agent,
        result.reply,
        agent === 'agent1' ? 'Saved to Vault' : `Recalled (${result.recalledCount})`,
      )
      playSfx('chime')
      if (result.live) void syncVault()
      setBusy(false)
      refreshUi()
    },
    [userId, memories, refreshUi, syncVault],
  )

  const runCouncilTask = useCallback(
    async (message: string) => {
      unlockAudio()
      setTrackState('rush')
      startBgm('rush')
      setBusy(true)
      setSelectedAgentId('judge')
      const world = worldRef.current
      playSfx('council')

      setAgentWorking(world, 'architect', `Designing systems approach: "${message}"`, 'Working')
      setAgentWorking(world, 'pragmatist', `Scoping fast MVP path: "${message}"`, 'Working')
      setAgentWorking(world, 'critic', `Checking edge cases: "${message}"`, 'Working')
      setAgentWorking(world, 'judge', `Gathering Council around Shared Vault`, 'Observing', { x: 480, y: 158 })

      spawnMemoryPacket(world, VAULT_POS, world.agents.architect.desk, '#38bdf8', 'Context')
      spawnMemoryPacket(world, VAULT_POS, world.agents.pragmatist.desk, '#34d399', 'Context')
      spawnMemoryPacket(world, VAULT_POS, world.agents.critic.desk, '#f472b6', 'Context')
      refreshUi()

      const res = await runVaultCouncil(userId, message, memories)
      setVaultLive(res.live)

      setAgentCompleted(world, 'architect', res.architect, 'Submitted')
      setAgentCompleted(world, 'pragmatist', res.pragmatist, 'Submitted')
      setAgentCompleted(world, 'critic', res.critic, 'Submitted')

      spawnMemoryPacket(world, world.agents.architect.desk, VAULT_POS, '#38bdf8', 'Brief')
      spawnMemoryPacket(world, world.agents.pragmatist.desk, VAULT_POS, '#34d399', 'Brief')
      spawnMemoryPacket(world, world.agents.critic.desk, VAULT_POS, '#f472b6', 'Brief')

      setAgentCompleted(world, 'judge', res.judge, 'Verdict Ready')
      playSfx('chime')
      setTrackState('funk')
      startBgm('funk')
      setBusy(false)
      refreshUi()
    },
    [userId, memories, refreshUi],
  )

  async function handleSampleFlow() {
    if (busy) return
    await runChatTask('agent1', "Hi, I'm Rajat from Pune. I'm building ProDucktive and I love filter coffee.")
    await new Promise((r) => window.setTimeout(r, 2400))
    await runChatTask('agent2', 'Where am I from and what drink should you order me?')
  }

  function handleDispatch(e: React.FormEvent) {
    e.preventDefault()
    if (!prompt.trim() || busy) return
    const text = prompt.trim()
    setPrompt('')
    if (mode === 'council') {
      void runCouncilTask(text)
    } else {
      void runChatTask(mode, text)
    }
  }

  return (
    <div className="prod-shell">
      {/* Top Neo-Brutalist Cozy Header */}
      <header className="top-bar">
        <div className="brand-group">
          <span className="brand-dot" />
          <div>
            <h1 className="brand-name">ProDucktive</h1>
            <span className="brand-sub">producktive.in · What do my AI agents do all day?</span>
          </div>
          <span className={`live-chip ${vaultLive ? 'is-live' : ''}`}>
            {vaultLive ? 'LIVE · OBSERVING' : 'LOCAL VAULT'}
          </span>
        </div>

        <div className="top-actions">
          <button type="button" className="btn-brutal btn-yellow" onClick={handleSampleFlow} disabled={busy}>
            ▶ Sample Flow
          </button>
          <button type="button" className="btn-brutal btn-white" onClick={() => handleThrowBall()}>
            🎾 Throw Ball
          </button>
          <button type="button" className="btn-brutal btn-white" onClick={handleTogglePause}>
            {paused ? '▶ Resume' : '⏸ Pause'}
          </button>

          <div className="jukebox-bar" role="group" aria-label="Office music jukebox">
            <button type="button" className="jk-btn" onClick={handleToggleBgm}>
              {bgmMuted ? '🎵 Off' : '🎵'}
            </button>
            {TRACKS.map((t) => (
              <button
                key={t.id}
                type="button"
                className={`jk-btn ${track === t.id && !bgmMuted ? 'is-on' : ''}`}
                onClick={() => handleSelectTrack(t.id)}
              >
                {t.label}
              </button>
            ))}
            <button type="button" className="jk-btn" onClick={handleToggleMute}>
              {muted ? '🔇' : '🔊'}
            </button>
          </div>
        </div>
      </header>

      {/* Main Split: Cozy 2D Living Office + Side Inspector / Shared Vault */}
      <main className="hub-grid">
        <div className="office-column">
          <AgentOfficeCanvas
            worldRef={worldRef}
            selectedAgentId={selectedAgentId}
            memoryCount={memories.length}
            onSelectAgent={(id) => {
              playSfx('click')
              setSelectedAgentId(id)
              refreshUi(id)
            }}
            onThrowBallAt={(x, y) => handleThrowBall(x, y)}
          />

          {/* Command Bar: Dispatch Tasks to Agent 1, Agent 2, or 3+1 Council */}
          <section className="command-bar">
            <div className="mode-tabs" role="tablist" aria-label="Select agent target">
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'agent1'}
                className={`mode-tab ${mode === 'agent1' ? 'is-active' : ''}`}
                onClick={() => setMode('agent1')}
              >
                Agent 1 · Auto-Learn
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'agent2'}
                className={`mode-tab ${mode === 'agent2' ? 'is-active' : ''}`}
                onClick={() => setMode('agent2')}
              >
                Agent 2 · Recall
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'council'}
                className={`mode-tab ${mode === 'council' ? 'is-active' : ''}`}
                onClick={() => setMode('council')}
              >
                ⚖️ Council (3+1 Parallel)
              </button>
            </div>

            <form className="prompt-form" onSubmit={handleDispatch}>
              <input
                type="text"
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder={
                  mode === 'agent1'
                    ? 'Tell Agent 1 a fact (e.g. "I moved to Bengaluru and prefer TypeScript")...'
                    : mode === 'agent2'
                      ? 'Ask Agent 2 something you told Agent 1...'
                      : 'Dispatch a question to Architect, Pragmatist, Critic + Judge...'
                }
                disabled={busy}
              />
              <button type="submit" className="btn-brutal btn-mint" disabled={busy || !prompt.trim()}>
                {busy ? 'Agents Working...' : 'Send Task →'}
              </button>
            </form>

            <div className="quick-chips">
              <span>Quick dispatch:</span>
              <button
                type="button"
                className="quick-chip"
                disabled={busy}
                onClick={() => void runChatTask('agent1', 'I live in Pune, build AI agent tools, and drink filter coffee.')}
              >
                + Tell Agent 1 intro
              </button>
              <button
                type="button"
                className="quick-chip"
                disabled={busy}
                onClick={() => void runChatTask('agent2', 'What city do I live in and what do I drink?')}
              >
                ? Ask Agent 2 recall
              </button>
              <button
                type="button"
                className="quick-chip"
                disabled={busy}
                onClick={() => void runCouncilTask('How should we coordinate 6 agents around one shared memory vault?')}
              >
                ⚖️ Ask 3+1 Council
              </button>
            </div>
          </section>
        </div>

        <div className="side-column">
          {selectedAgentId && (
            <AgentInspector agent={inspectedAgent} onClose={() => setSelectedAgentId(null)} />
          )}
          <VaultPanel
            userId={userId}
            memories={memories}
            isLive={vaultLive}
            onRefresh={() => void syncVault()}
            onQuickLearn={(fact) => void runChatTask('agent1', fact)}
          />
        </div>
      </main>
    </div>
  )
}
