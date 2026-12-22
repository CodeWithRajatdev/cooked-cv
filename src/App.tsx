import { useCallback, useEffect, useRef, useState } from 'react'
import { fetchVaultMemories, runVaultCouncil, sendVaultChat, type CouncilResult } from './api/vault'
import { AgentInspector } from './components/AgentInspector'
import { AgentOffice3D } from './components/AgentOffice3D'
import { ApiConnectView } from './components/ApiConnectView'
import { CouncilView } from './components/CouncilView'
import { Landing3D } from './components/Landing3D'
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

type NavTab = 'home' | 'council' | 'memories' | 'graph' | 'api'

const TRACKS: Array<{ id: BgmTrack; label: string }> = [
  { id: 'lofi', label: 'Lo-Fi' },
  { id: 'rush', label: 'Rush' },
  { id: 'funk', label: 'Funk' },
]

const TAB_TITLES: Record<NavTab, string> = {
  home: '3D LIVING AGENT HQ',
  council: 'MULTI-AGENT COUNCIL',
  memories: 'SHARED MEMORY VAULT',
  graph: 'LIVE MEMORY GRAPH',
  api: 'CONNECT YOUR AGENT',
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
  const [showLanding, setShowLanding] = useState(true)
  const [userId] = useState<string>(() => getOrCreateUserId())
  const [activeTab, setActiveTab] = useState<NavTab>('home')
  const worldRef = useRef<OfficeWorld>(createInitialWorld())
  const [selectedAgentId, setSelectedAgentId] = useState<AgentId | null>(null)
  const [inspectedAgent, setInspectedAgent] = useState(() => createInitialWorld().agents.agent1)
  const [showVaultDrawer, setShowVaultDrawer] = useState(false)
  const [memories, setMemories] = useState<MemoryItem[]>([])
  const [searchQuery, setSearchQuery] = useState('')
  const [vaultLive, setVaultLive] = useState(true)
  const [prompt, setPrompt] = useState('')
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

  // Single Integrated ProDucktive Agent: handles multi-instructions, updates Memory Vault & moves ducks
  const runIntegratedAgent = useCallback(
    async (message: string) => {
      unlockAudio()
      startBgm('lofi')
      setBusy(true)
      setSelectedAgentId('agent1')
      const world = worldRef.current

      setAgentWorking(world, 'agent1', `Processing instruction & updating Shared Vault: "${message}"`, 'Working')
      setAgentWorking(world, 'agent2', `Syncing latest Vault context for connected bots`, 'Syncing')
      playSfx('packet')
      spawnMemoryPacket(world, world.agents.agent1.desk, VAULT_POS, '#fb923c', 'Sync')
      spawnMemoryPacket(world, VAULT_POS, world.agents.agent2.desk, '#a78bfa', 'Broadcast')
      refreshUi('agent1')

      const result = await sendVaultChat(userId, 'agent1', message, memories)
      setVaultLive(result.live)

      if (result.learnedFacts.length > 0) {
        const added: MemoryItem[] = result.learnedFacts.map((fact, idx) => ({
          id: `local-${Date.now()}-${idx}`,
          user_id: userId,
          fact,
          category: 'general',
          source_agent: 'producktive',
          created_at: new Date().toISOString(),
        }))
        setMemories((prev) => [...added, ...prev])
      }

      setAgentCompleted(world, 'agent1', result.reply, 'Synced Vault')
      setAgentCompleted(world, 'agent2', 'All connected local/cloud agents updated.', 'In Sync')
      playSfx('chime')
      if (result.live) void syncVault()
      setBusy(false)
      refreshUi('agent1')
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

      setAgentWorking(world, 'architect', `Designing systems approach: "${message}"`, 'Debating')
      setAgentWorking(world, 'pragmatist', `Scoping fast shippable path: "${message}"`, 'Debating')
      setAgentWorking(world, 'critic', `Stress-testing edge cases: "${message}"`, 'Debating')
      setAgentWorking(world, 'judge', `Gathering Council around Shared Vault`, 'Judging', { x: 480, y: 158 })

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
    await runIntegratedAgent("Hi, I'm Rajat from Pune, a B.Tech IT student building ProDucktive who loves filter coffee.")
    await new Promise((r) => window.setTimeout(r, 1500))
    await runCouncilTask('Given what you know about me, plan my ideal weekend build sprint.')
  }

  function handleDispatch(e: React.FormEvent) {
    e.preventDefault()
    if (!prompt.trim() || busy) return
    const text = prompt.trim()
    setPrompt('')
    void runIntegratedAgent(text)
  }

  if (showLanding) {
    return (
      <Landing3D
        onEnterHq={() => {
          unlockAudio()
          startBgm('lofi')
          setShowLanding(false)
          setActiveTab('home')
        }}
        onOpenCouncil={() => {
          unlockAudio()
          startBgm('lofi')
          setShowLanding(false)
          setActiveTab('council')
        }}
        onOpenApi={() => {
          setShowLanding(false)
          setActiveTab('api')
        }}
      />
    )
  }

  const filteredMemories = searchQuery.trim()
    ? memories.filter((m) => m.fact.toLowerCase().includes(searchQuery.trim().toLowerCase()))
    : memories

  return (
    <div className="dash-layout">
      {/* Neo-Brutalist Left Sidebar */}
      <aside className="dash-sidebar" aria-label="ProDucktive navigation">
        <button type="button" className="sidebar-brand-btn" onClick={() => setShowLanding(true)}>
          <span className="brand-square">🦆</span>
          <span className="brand-word">PRODUCKTIVE</span>
        </button>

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
            <span>🏠 3D HQ</span>
            <span className="nav-tag">FULL</span>
          </button>

          <div className="nav-group-label">AGENTS</div>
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
            <button type="button" className="btn-brutal btn-mint" onClick={() => setActiveTab('memories')}>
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

        {/* TAB 1: FULL-SCREEN 3D HQ */}
        {activeTab === 'home' && (
          <div className="hq-fullscreen-wrap">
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

            {/* Floating HQ Quick Controls (Top-Right below Sky toggle) */}
            <div className="hq-float-controls">
              <button type="button" className="btn-brutal btn-white" onClick={() => handleThrowBall()}>
                🎾 Throw Ball
              </button>
              <button type="button" className="btn-brutal btn-white" onClick={handleTogglePause}>
                {paused ? '▶ Resume' : '⏸ Pause'}
              </button>
              <button
                type="button"
                className="btn-brutal btn-yellow"
                onClick={() => setShowVaultDrawer((v) => !v)}
              >
                📦 Vault ({memories.length})
              </button>
            </div>

            {/* Floating Right Drawer (only when inspecting a duck or toggling Vault) */}
            {(selectedAgentId || showVaultDrawer) && (
              <div className="hq-float-drawer">
                {selectedAgentId && (
                  <AgentInspector agent={inspectedAgent} onClose={() => setSelectedAgentId(null)} />
                )}
                {showVaultDrawer && (
                  <VaultPanel
                    userId={userId}
                    memories={filteredMemories}
                    isLive={vaultLive}
                    onRefresh={() => void syncVault()}
                    onQuickLearn={(fact) => void runIntegratedAgent(fact)}
                  />
                )}
              </div>
            )}

            {/* Floating Bottom Integrated Agent Command Bar */}
            <form className="hq-float-command" onSubmit={handleDispatch}>
              <span className="cmd-badge">🦆 INTEGRATED AGENT</span>
              <input
                type="text"
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder="Give multi-step instructions or share facts — every connected agent shares this Memory Vault..."
                disabled={busy}
              />
              <button type="submit" className="btn-brutal btn-mint" disabled={busy || !prompt.trim()}>
                {busy ? 'Ducks Working...' : 'Send →'}
              </button>
              <button
                type="button"
                className="btn-brutal btn-pink"
                disabled={busy || !prompt.trim()}
                onClick={() => {
                  if (!prompt.trim()) return
                  const q = prompt.trim()
                  setPrompt('')
                  void runCouncilTask(q)
                }}
              >
                ⚡ Ask Council
              </button>
            </form>
          </div>
        )}

        {activeTab !== 'home' && (
          <div className="dash-body">
            {activeTab === 'council' && (
              <CouncilView busy={busy} lastResult={councilResult} onAskCouncil={runCouncilTask} />
            )}

            {activeTab === 'memories' && (
              <VaultPanel
                userId={userId}
                memories={filteredMemories}
                isLive={vaultLive}
                onRefresh={() => void syncVault()}
                onQuickLearn={(fact) => void runIntegratedAgent(fact)}
              />
            )}

            {activeTab === 'graph' && <MemoryGraphView userId={userId} memories={filteredMemories} />}

            {activeTab === 'api' && <ApiConnectView userId={userId} />}
          </div>
        )}
      </div>
    </div>
  )
}
