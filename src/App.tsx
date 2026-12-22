import { useCallback, useEffect, useState } from 'react'
import { InspectorCard } from './components/InspectorCard'
import { MemePopup } from './components/MemePopup'
import { OfficeFloor } from './components/OfficeFloor'
import { OrigamiLoader } from './components/OrigamiLoader'
import {
  getBgmMuted,
  getBgmTrack,
  getMuted,
  playSfx,
  setBgmMuted,
  setMuted,
  speakLine,
  startBgm,
  stopVoice,
  unlockAudio,
} from './game/audio'
import { DEMO_CV_TEXT, DEMO_NOTION_DUMP, DEMO_PAYLOADS, ROLE_BRIEFS } from './game/demoData'
import { compileTailoredResume, createIdleOffice, getActiveBullet, routeProofCard, startOfficeShift } from './game/engine'
import type { BgmTrack, BossId, DuckAgentId, OfficeState, RoastPayload } from './game/types'

const ROLE_IDS: BossId[] = ['tech', 'hr', 'nontech', 'knowitall']
const TRACKS: Array<{ id: BgmTrack; label: string }> = [
  { id: 'lofi', label: 'Lo-Fi' },
  { id: 'rush', label: 'Rush' },
  { id: 'funk', label: 'Funk' },
]

export default function App() {
  const [roleId, setRoleId] = useState<BossId>('tech')
  const [office, setOffice] = useState<OfficeState>(() => createIdleOffice('tech'))
  const [selectedDuckId, setSelectedDuckId] = useState<DuckAgentId | null>(null)
  const [showPaste, setShowPaste] = useState(false)
  const [cvText, setCvText] = useState('')
  const [notionLog, setNotionLog] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [muted, setMutedState] = useState(getMuted())
  const [bgmMuted, setBgmMutedState] = useState(getBgmMuted())
  const [track, setTrackState] = useState<BgmTrack>(getBgmTrack())
  const [shakeKey, setShakeKey] = useState(0)
  const [copied, setCopied] = useState(false)

  const role = ROLE_BRIEFS[roleId]
  const activeBullet = getActiveBullet(office)

  function handleSelectRole(nextRole: BossId) {
    playSfx('click')
    setRoleId(nextRole)
    if (office.phase === 'idle') {
      setOffice(createIdleOffice(nextRole))
    }
  }

  function handleSelectTrack(nextTrack: BgmTrack) {
    unlockAudio()
    setTrackState(nextTrack)
    if (bgmMuted) {
      setBgmMuted(false)
      setBgmMutedState(false)
    }
    startBgm(nextTrack)
  }

  function toggleMute() {
    const next = !muted
    setMuted(next)
    setMutedState(next)
  }

  function toggleBgm() {
    unlockAudio()
    const next = !bgmMuted
    setBgmMuted(next)
    setBgmMutedState(next)
  }

  function launchShift(payload: RoastPayload) {
    unlockAudio()
    const fresh = startOfficeShift(payload)
    setOffice(fresh)
    setSelectedDuckId(null)
    setShowPaste(false)
    setErrorMsg(null)
    setTrackState('rush')
    startBgm('rush')
    playSfx('quack')
    const first = getActiveBullet(fresh)
    if (first) {
      speakLine(first.roast, payload.source === 'live')
    }
  }

  function handleLoadDemo() {
    launchShift(DEMO_PAYLOADS[roleId])
  }

  async function handleStartCustom() {
    if (cvText.trim().length < 30) return
    unlockAudio()
    setIsLoading(true)
    setErrorMsg(null)
    try {
      const res = await fetch('/api/roast', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ bossId: roleId, cvText, notionLog }),
      })
      if (!res.ok) throw new Error(`Roast API ${res.status}`)
      const payload = (await res.json()) as RoastPayload
      launchShift(payload)
    } catch {
      setErrorMsg('Live AI unavailable right now — loaded the Demo Grind instead.')
      launchShift(DEMO_PAYLOADS[roleId])
    } finally {
      setIsLoading(false)
    }
  }

  const handleRouteCard = useCallback((cardId: string) => {
    setOffice((prev) => {
      if (prev.phase !== 'active') return prev
      const next = routeProofCard(prev, cardId)
      const outcome = next.lastOutcome
      if (!outcome) return next

      const live = next.payload?.source === 'live'

      if (outcome.verdict === 'crit') {
        playSfx('quack')
        playSfx('crit')
      } else if (outcome.verdict === 'backfire') {
        playSfx('trombone')
        setShakeKey((k) => k + 1)
      } else {
        playSfx('click')
      }

      if (next.phase === 'won') {
        playSfx('printer')
        playSfx('win')
        setTrackState('funk')
        startBgm('funk')
        speakLine(ROLE_BRIEFS[next.roleId].winLine, live)
      } else if (next.phase === 'lost') {
        playSfx('lose')
        setTrackState('lofi')
        startBgm('lofi')
        speakLine(ROLE_BRIEFS[next.roleId].loseLine, live)
      } else {
        speakLine(outcome.line, live)
      }
      return next
    })
  }, [])

  // Keyboard shortcuts 1–7 for routing Inbox proof cards
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (office.phase !== 'active' || !office.payload) return
      if (e.target instanceof HTMLTextAreaElement || e.target instanceof HTMLInputElement) return
      const idx = Number(e.key) - 1
      if (idx >= 0 && idx < office.payload.cards.length) {
        const card = office.payload.cards[idx]
        if (card && !office.usedCardIds.includes(card.id)) {
          handleRouteCard(card.id)
        }
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [office.phase, office.payload, office.usedCardIds, handleRouteCard])

  function handleReset() {
    stopVoice()
    setOffice(createIdleOffice(roleId))
    setSelectedDuckId(null)
    setTrackState('lofi')
    startBgm('lofi')
  }

  const tailoredMd = office.phase === 'won' ? compileTailoredResume(office) : ''

  function handleCopyMd() {
    navigator.clipboard.writeText(tailoredMd).then(() => {
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1800)
    })
  }

  function handleDownloadMd() {
    const blob = new Blob([tailoredMd], { type: 'text/markdown;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `producktive-${office.roleId}-resume.md`
    a.click()
    URL.revokeObjectURL(url)
  }

  const inspectedDuck = selectedDuckId ? office.ducks[selectedDuckId] : null
  const currentRoastLine = office.lastOutcome
    ? office.lastOutcome.line
    : activeBullet
      ? activeBullet.roast
      : role.tagline

  return (
    <div className={`hq-root ${shakeKey > 0 ? 'do-shake' : ''}`} key={`hq-${shakeKey}`}>
      {isLoading && <OrigamiLoader label="Sync Duck is briefing the Match Squad..." />}

      {/* Clean Top Office Bar */}
      <header className="hq-header">
        <div className="hq-brand">
          <img src="/assets/ducks/sync-duck.svg" alt="" className="brand-duck" />
          <div>
            <h1 className="brand-title">ProDucktive HQ</h1>
            <span className="brand-domain">producktive.in · Duck Agent Office</span>
          </div>
        </div>

        <div className="hq-controls">
          <div className="jukebox" role="group" aria-label="Office music jukebox">
            <button type="button" className="chip-btn" onClick={toggleBgm} aria-pressed={bgmMuted}>
              {bgmMuted ? '🎵 Off' : '🎵 BGM'}
            </button>
            {TRACKS.map((t) => (
              <button
                key={t.id}
                type="button"
                className={`chip-btn ${track === t.id && !bgmMuted ? 'is-active' : ''}`}
                onClick={() => handleSelectTrack(t.id)}
              >
                {t.label}
              </button>
            ))}
          </div>

          <button type="button" className="chip-btn" onClick={toggleMute} aria-pressed={muted}>
            {muted ? '🔇 Muted' : '🔊 Voice + SFX'}
          </button>
        </div>
      </header>

      {/* Mission Brief + Action Bar */}
      <section className="mission-bar">
        <div className="role-pills" role="group" aria-label="Target role">
          <span className="mission-label">MISSION BRIEF:</span>
          {ROLE_IDS.map((id) => (
            <button
              key={id}
              type="button"
              className={`role-pill ${roleId === id ? 'is-selected' : ''}`}
              onClick={() => handleSelectRole(id)}
              disabled={office.phase === 'active'}
            >
              {ROLE_BRIEFS[id].label}
            </button>
          ))}
        </div>

        <div className="mission-actions">
          <button type="button" className="btn-primary" onClick={handleLoadDemo} disabled={isLoading}>
            {office.phase === 'idle' ? '🦆 Load Demo Grind' : '↻ Restart Demo'}
          </button>
          <button
            type="button"
            className="btn-secondary"
            onClick={() => setShowPaste((v) => !v)}
            aria-expanded={showPaste}
          >
            {showPaste ? 'Hide Paste' : '📋 Paste Notion / Logs'}
          </button>
          {office.phase !== 'idle' && (
            <button type="button" className="btn-ghost" onClick={handleReset}>
              Idle Office
            </button>
          )}
        </div>
      </section>

      {errorMsg && (
        <div className="soft-alert" role="alert">
          {errorMsg}
        </div>
      )}

      {showPaste && (
        <section className="paste-drawer">
          <div className="drawer-head">
            <span>PASTE YOUR CV + NOTION / DAILY LOGS (POWERED BY LIVE CLOUDFLARE AI)</span>
            <button
              type="button"
              className="btn-link-soft"
              onClick={() => {
                setCvText(DEMO_CV_TEXT)
                setNotionLog(DEMO_NOTION_DUMP)
              }}
            >
              Fill Sample Dump
            </button>
          </div>
          <div className="paste-grid">
            <label className="paste-field">
              <span>Current CV / Resume Bullets</span>
              <textarea
                rows={4}
                value={cvText}
                onChange={(e) => setCvText(e.target.value)}
                placeholder="Paste your resume text here (30+ chars)..."
                maxLength={6000}
              />
            </label>
            <label className="paste-field">
              <span>Notion / Daily Streak Log (one build or win per line)</span>
              <textarea
                rows={4}
                value={notionLog}
                onChange={(e) => setNotionLog(e.target.value)}
                placeholder="[10d streak] Built Redis cache cutting p95 latency from 500ms to 40ms..."
                maxLength={4000}
              />
            </label>
          </div>
          <div className="drawer-foot">
            <span className="muted-note">
              {cvText.trim().length < 30 ? 'Paste at least 30 characters of CV text.' : 'Ready for live Match Squad scan.'}
            </span>
            <button
              type="button"
              className="btn-primary"
              disabled={cvText.trim().length < 30 || isLoading}
              onClick={handleStartCustom}
            >
              Wake Ducks with Live AI →
            </button>
          </div>
        </section>
      )}

      {/* Living Pastel Duck Office */}
      <OfficeFloor
        state={office}
        selectedDuckId={selectedDuckId}
        onSelectDuck={(id) => {
          playSfx('quack')
          setSelectedDuckId((prev) => (prev === id ? null : id))
        }}
        lastPodId={office.lastOutcome?.podId ?? null}
        lastVerdict={office.lastOutcome?.verdict ?? null}
      />

      {/* Click-to-Inspect Retro Duck Card */}
      {inspectedDuck && (
        <InspectorCard
          duck={inspectedDuck}
          onClose={() => setSelectedDuckId(null)}
          onSpeak={(line) => speakLine(line, office.payload?.source === 'live')}
        />
      )}

      {/* Idle Prompt */}
      {office.phase === 'idle' && (
        <section className="idle-card">
          <div>
            <h2>The ducks are snoozing.</h2>
            <p>
              Pick a target role above (<strong>{role.label}</strong> · {role.company}) and hit{' '}
              <strong>Load Demo Grind</strong> to drop your Notion logs into Sync Duck&apos;s inbox.
            </p>
          </div>
          <button type="button" className="btn-primary" onClick={handleLoadDemo}>
            🦆 Wake Up Office
          </button>
        </section>
      )}

      {/* Active Gameplay: Bullet + Roast + Meme + Inbox Card Tray */}
      {office.phase === 'active' && office.payload && (
        <section className="work-bench">
          <div className="bench-top">
            <div className="bullet-card">
              <div className="card-kicker">
                <span>
                  ACTIVE CV BULLET ({Object.keys(office.fixedBullets).length}/{office.payload.weakBullets.length} PRINT-READY)
                </span>
                <span>TARGET: {role.label.toUpperCase()}</span>
              </div>
              {activeBullet && <p className="active-bullet-text">“{activeBullet.original}”</p>}
              <div className="boss-speech">
                <div className="boss-speech-head">
                  <span>📢 {role.bossName}</span>
                  <button
                    type="button"
                    className="btn-link-soft"
                    onClick={() => speakLine(currentRoastLine, office.payload?.source === 'live')}
                  >
                    🔊 Replay
                  </button>
                </div>
                <p className="boss-quote">{currentRoastLine}</p>
              </div>
            </div>

            {office.lastOutcome && (
              <div className="meme-slot">
                <MemePopup
                  tag={office.lastOutcome.memeTag}
                  keyId={`${office.log.length}-${office.lastOutcome.memeTag}`}
                />
              </div>
            )}
          </div>

          <div className="inbox-tray">
            <div className="card-kicker">
              <span>INBOX PROOF CARDS — ROUTE TO MATCH SQUAD PODS</span>
              <span>CLICK OR PRESS 1–{office.payload.cards.length}</span>
            </div>
            <div className="tray-grid">
              {office.payload.cards.map((card, i) => {
                const used = office.usedCardIds.includes(card.id)
                return (
                  <button
                    key={card.id}
                    type="button"
                    className={`proof-ticket ${used ? 'is-used' : ''} ${card.streakDays >= 7 ? 'is-strong' : ''}`}
                    disabled={used}
                    onClick={() => handleRouteCard(card.id)}
                  >
                    <div className="ticket-top">
                      <span className="ticket-key">{i + 1}</span>
                      <span className="ticket-src">{card.source}</span>
                      <span className="ticket-streak">{card.streakDays > 0 ? `🔥 ${card.streakDays}d` : '0d'}</span>
                    </div>
                    <div className="ticket-title">{card.title}</div>
                    <div className="ticket-foot">{used ? 'Routed' : 'Send to Pod →'}</div>
                  </button>
                )
              })}
            </div>
          </div>
        </section>
      )}

      {/* Win Reward: Forge Duck's Pixel Printer Output */}
      {office.phase === 'won' && (
        <section className="printer-reward">
          <div className="printer-head">
            <div className="printer-title">
              <img src="/assets/ducks/forge-duck.svg" alt="Forge Duck" className="inspector-avatar" />
              <div>
                <span className="state-pill state-handoff">PRINTED BY FORGE DUCK</span>
                <h2>Tailored {role.label} Resume Ready!</h2>
              </div>
            </div>
            <div className="printer-actions">
              <button type="button" className="btn-secondary" onClick={handleCopyMd}>
                {copied ? 'Copied ✓' : 'Copy Markdown'}
              </button>
              <button type="button" className="btn-primary" onClick={handleDownloadMd}>
                ⬇ Download .md
              </button>
            </div>
          </div>
          <pre className="printer-paper">{tailoredMd}</pre>
          <div className="reward-foot">
            <button type="button" className="btn-secondary" onClick={handleLoadDemo}>
              Run Another Shift
            </button>
          </div>
        </section>
      )}

      {/* Lose State: Calm Rejection Slip */}
      {office.phase === 'lost' && (
        <section className="archive-slip">
          <div className="printer-title">
            <img src="/assets/ducks/roast-boss-duck.svg" alt="Roast Boss Duck" className="inspector-avatar" />
            <div>
              <span className="state-pill state-slacking">IMPATIENCE MAXED</span>
              <h2>Roast Boss Archived the Draft</h2>
            </div>
          </div>
          <p className="archive-quote">“{role.loseLine}”</p>
          <p className="muted-note">
            Tip: Route high-streak shipped proof cards that match <strong>{role.label}</strong> and skip the fluff!
          </p>
          <button type="button" className="btn-primary" onClick={handleLoadDemo}>
            🦆 Try Shift Again
          </button>
        </section>
      )}
    </div>
  )
}
