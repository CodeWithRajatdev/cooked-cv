import { useCallback, useEffect, useRef, useState } from 'react'
import { fetchVaultMemories, runVaultCouncil, sendVaultChat, type CouncilResult } from './api/vault'
import { AgentInspector } from './components/AgentInspector'
import { AgentOffice3D } from './components/AgentOffice3D'
import { CouncilView } from './components/CouncilView'
import { MemoryGraphView } from './components/MemoryGraphView'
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

type NavTab = 'home' | 'playground' | 'council' | 'memories' | 'graph' | 'api'
type DispatchMode = 'agent1' | 'agent2' | 'council'

const TRACKS: Array<{ id: BgmTrack; label: string }> = [
  { id: 'lofi', label: 'Lo-Fi' },
  { id: 'rush', label: 'Rush' },
  { id: 'funk', label: 'Funk' },
]

const TAB_TITLES: Record<NavTab, string> = {
  home: 'LIVING AGENT OFFICE',
  playground: '3-COLUMN PLAYGROUND',
  council: 'MULTI-AGENT COUNCIL',
  memories: 'SHARED MEMORY VAULT',
  graph: 'LIVE MEMORY GRAPH',
  api: 'API & CONNECT',
}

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
  const [activeTab, setActiveTab] = useState<NavTab>('home')
  const worldRef = useRef<OfficeWorld>(createInitialWorld())
  const [selectedAgentId, setSelectedAgentId] = useState<AgentId | null>('agent1')
  const [inspectedAgent, setInspectedAgent] = useState(() => createInitialWorld().agents.agent1)
  const [memories, setMemories] = useState<MemoryItem[]>([])
  const [searchQuery, setSearchQuery] = useState('')
  const [vaultLive, setVaultLive] = useState(true)
  const [mode, setMode] = useState<DispatchMode>('agent1')
  const [prompt, setPrompt] = useState('')
  const [pgAgent1Input, setPgAgent1Input] = useState('')
  const [pgAgent2Input, setPgAgent2Input] = useState('')
  const [pgAgent1Log, setPgAgent1Log] = useState<string[]>([])
  const [pgAgent2Log, setPgAgent2Log] = useState<string[]>([])
  const [councilResult, setCouncilResult] = useState<CouncilResult | null>(null)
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
      refreshUi(agent)

      const result = await sendVaultChat(userId, agent, message, memories)
      setVaultLive(result.live)

      if (agent === 'agent1') {
        setPgAgent1Log((prev) => [`You: ${message}`, `Agent 1: ${result.reply}`, ...prev].slice(0, 8))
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
      } else {
        setPgAgent2Log((prev) => [`You: ${message}`, `Agent 2: ${result.reply}`, ...prev].slice(0, 8))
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
      refreshUi(agent)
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
      refreshUi('judge')

      const res = await runVaultCouncil(userId, message, memories)
      setVaultLive(res.live)
      setCouncilResult(res)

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
      refreshUi('judge')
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

  const filteredMemories = searchQuery.trim()
    ? memories.filter((m) => m.fact.toLowerCase().includes(searchQuery.trim().toLowerCase()))
    : memories

  return (
    <div className="dash-layout">
      {/* Neo-Brutalist Left Sidebar matching user's screenshot */}
      <aside className="dash-sidebar" aria-label="ProDucktive navigation">
        <div className="sidebar-brand">
          <span className="brand-square">🦆</span>
          <span className="brand-word">PRODUCKTIVE</span>
        </div>

        <div className="user-pill-card">
          <span className="user-avatar-sq">{userId.slice(-2).toUpperCase()}</span>
          <span className="user-id-txt">{userId}</span>
          <span className="pill-live-sm">{vaultLive ? 'LIVE' : 'LOCAL'}</span>
        </div>

        <nav className="side-nav">
          <button
            type="button"
            className={`nav-btn ${activeTab === 'home' ? 'is-active' : ''}`}
            onClick={() => setActiveTab('home')}
          >
            <span>🏠 Home</span>
          </button>

          <div className="nav-group-label">AGENTS</div>
          <button
            type="button"
            className={`nav-btn ${activeTab === 'playground' ? 'is-active' : ''}`}
            onClick={() => setActiveTab('playground')}
          >
            <span>▷ Playground</span>
            <span className="nav-tag">3-COL</span>
          </button>
          <button
            type="button"
            className={`nav-btn ${activeTab === 'council' ? 'is-active' : ''}`}
            onClick={() => setActiveTab('council')}
          >
            <span>⚡ Council Judge</span>
            <span className="nav-tag">3+1</span>
          </button>

          <div className="nav-group-label">MEMORY</div>
          <button
            type="button"
            className={`nav-btn ${activeTab === 'memories' ? 'is-active' : ''}`}
            onClick={() => setActiveTab('memories')}
          >
            <span>▤ Memories</span>
            <span className="nav-tag">{memories.length}</span>
          </button>
          <button
            type="button"
            className={`nav-btn ${activeTab === 'graph' ? 'is-active' : ''}`}
            onClick={() => setActiveTab('graph')}
          >
            <span>☍ Graph</span>
            <span className="nav-tag">LIVE</span>
          </button>

          <div className="nav-group-label">BUILD</div>
          <button
            type="button"
            className={`nav-btn ${activeTab === 'api' ? 'is-active' : ''}`}
            onClick={() => setActiveTab('api')}
          >
            <span>&lt;&gt; API &amp; Connect</span>
          </button>
        </nav>

        <div className="stack-footer-card">
          <strong>Cloudflare Workers AI</strong>
          <span>Llama 3.3 70B · BGE 768d · D1 · Vectorize</span>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="dash-main">
        <header className="dash-topbar">
          <div className="topbar-left">
            <span className="topbar-title">{TAB_TITLES[activeTab]}</span>
          </div>

          <div className="topbar-right">
            <input
              type="search"
              className="search-input"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search memories..."
              aria-label="Search memories"
            />
            <button type="button" className="btn-brutal btn-yellow" onClick={handleSampleFlow} disabled={busy}>
              ▶ SAMPLE FLOW
            </button>
            <button
              type="button"
              className="btn-brutal btn-mint"
              onClick={() => setActiveTab('memories')}
            >
              + MEMORY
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

        <div className="dash-body">
          {/* TAB 1: HOME — Living 2D AI Agent Office + Biscuit Fetch Dog */}
          {activeTab === 'home' && (
            <div className="hub-grid">
              <div className="office-column">
                <div className="office-toolbar">
                  <span className="live-chip is-live">LIVE · OBSERVING 6 AGENTS</span>
                  <div className="office-toolbar-btns">
                    <button type="button" className="btn-brutal btn-white" onClick={() => handleThrowBall()}>
                      🎾 Throw Ball
                    </button>
                    <button type="button" className="btn-brutal btn-white" onClick={handleTogglePause}>
                      {paused ? '▶ Resume' : '⏸ Pause'}
                    </button>
                  </div>
                </div>

                <AgentOffice3D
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
                          ? 'Tell Agent 1 a fact (e.g. "I moved to Pune and drink filter coffee")...'
                          : mode === 'agent2'
                            ? 'Ask Agent 2 something you told Agent 1...'
                            : 'Ask the 3+1 Council anything...'
                      }
                      disabled={busy}
                    />
                    <button type="submit" className="btn-brutal btn-mint" disabled={busy || !prompt.trim()}>
                      {busy ? 'Working...' : 'Send →'}
                    </button>
                  </form>
                </section>
              </div>

              <div className="side-column">
                {selectedAgentId && (
                  <AgentInspector agent={inspectedAgent} onClose={() => setSelectedAgentId(null)} />
                )}
                <VaultPanel
                  userId={userId}
                  memories={filteredMemories}
                  isLive={vaultLive}
                  onRefresh={() => void syncVault()}
                  onQuickLearn={(fact) => void runChatTask('agent1', fact)}
                />
              </div>
            </div>
          )}

          {/* TAB 2: PLAYGROUND (3-COL: Agent 1 | Live Vault | Agent 2) */}
          {activeTab === 'playground' && (
            <section className="playground-3col">
              <div className="side-card">
                <h3 className="side-title">Agent 1 · Auto-Learn</h3>
                <p className="side-sub">Tell Agent 1 anything — facts sync to Live Vault</p>
                <form
                  className="vault-add"
                  onSubmit={(e) => {
                    e.preventDefault()
                    if (!pgAgent1Input.trim() || busy) return
                    const msg = pgAgent1Input.trim()
                    setPgAgent1Input('')
                    void runChatTask('agent1', msg)
                  }}
                >
                  <input
                    type="text"
                    value={pgAgent1Input}
                    onChange={(e) => setPgAgent1Input(e.target.value)}
                    placeholder="e.g. I live in Pune..."
                  />
                  <button type="submit" className="btn-mini btn-yellow" disabled={busy || !pgAgent1Input.trim()}>
                    Send
                  </button>
                </form>
                <div className="pg-log">
                  {pgAgent1Log.map((line, i) => (
                    <div key={i} className="pg-line">
                      {line}
                    </div>
                  ))}
                </div>
              </div>

              <VaultPanel
                userId={userId}
                memories={filteredMemories}
                isLive={vaultLive}
                onRefresh={() => void syncVault()}
                onQuickLearn={(fact) => void runChatTask('agent1', fact)}
              />

              <div className="side-card">
                <h3 className="side-title">Agent 2 · Cross-Agent Recall</h3>
                <p className="side-sub">Separate chat — already knows what you told Agent 1</p>
                <form
                  className="vault-add"
                  onSubmit={(e) => {
                    e.preventDefault()
                    if (!pgAgent2Input.trim() || busy) return
                    const msg = pgAgent2Input.trim()
                    setPgAgent2Input('')
                    void runChatTask('agent2', msg)
                  }}
                >
                  <input
                    type="text"
                    value={pgAgent2Input}
                    onChange={(e) => setPgAgent2Input(e.target.value)}
                    placeholder="e.g. Where do I live?"
                  />
                  <button type="submit" className="btn-mini btn-mint" disabled={busy || !pgAgent2Input.trim()}>
                    Ask
                  </button>
                </form>
                <div className="pg-log">
                  {pgAgent2Log.map((line, i) => (
                    <div key={i} className="pg-line">
                      {line}
                    </div>
                  ))}
                </div>
              </div>
            </section>
          )}

          {/* TAB 3: COUNCIL JUDGE (3+1 Duck Debate Fight Ring!) */}
          {activeTab === 'council' && (
            <CouncilView busy={busy} lastResult={councilResult} onAskCouncil={runCouncilTask} />
          )}

          {/* TAB 4: MEMORIES */}
          {activeTab === 'memories' && (
            <VaultPanel
              userId={userId}
              memories={filteredMemories}
              isLive={vaultLive}
              onRefresh={() => void syncVault()}
              onQuickLearn={(fact) => void runChatTask('agent1', fact)}
            />
          )}

          {/* TAB 5: GRAPH */}
          {activeTab === 'graph' && <MemoryGraphView userId={userId} memories={filteredMemories} />}

          {/* TAB 6: API & CONNECT */}
          {activeTab === 'api' && (
            <section className="side-card">
              <h3 className="side-title">Connect Any AI Agent to Your ProDucktive Vault</h3>
              <p className="side-sub">Open REST API · No API Key Required · CORS Enabled</p>
              <pre className="api-snippet">{`# 1. Chat & Auto-Learn (Agent 1)
curl -X POST https://unified-memory.memrail.workers.dev/api/chat \\
  -H "Content-Type: application/json" \\
  -d '{"user_id":"${userId}","agent":"agent1","message":"I build AI tools in Pune"}'

# 2. List Shared Vault Memories
curl "https://unified-memory.memrail.workers.dev/api/memories?user_id=${userId}"

# 3. Query the 3+1 Duck Council
curl -X POST https://unified-memory.memrail.workers.dev/api/council \\
  -H "Content-Type: application/json" \\
  -d '{"user_id":"${userId}","message":"Best architecture for multi-agent memory?"}'`}</pre>
            </section>
          )}
        </div>
      </div>
    </div>
  )
}
