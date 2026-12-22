import { useState } from 'react'
import { BOSSES, DEMO_CV_TEXT, DEMO_NOTION_DUMP, ISLAND_PALETTES, PLAYER_AVATARS } from '../game/demoData'
import type { BossId, PlayerAvatarId } from '../game/types'
import { FloatingIsland } from './FloatingIsland'
import { OrigamiLoader } from './OrigamiLoader'

interface SetupScreenProps {
  selectedAvatar: PlayerAvatarId
  selectedBoss: BossId
  onSelectAvatar: (id: PlayerAvatarId) => void
  onSelectBoss: (id: BossId) => void
  onStartDemo: () => void
  onStartCustom: (cvText: string, notionLog: string) => void
  isLoading: boolean
  errorMsg: string | null
}

const AVATAR_LIST: PlayerAvatarId[] = ['rahul', 'neha', 'aarav', 'meera']
const BOSS_LIST: BossId[] = ['hr', 'tech', 'nontech', 'knowitall']

const ISLAND_NAMES: Record<BossId, string> = {
  hr: 'REJECTION RIVER',
  tech: 'PRODUCTION PEAK',
  nontech: 'SYNERGY CITADEL',
  knowitall: 'BAR-RAISER SPIRE',
}

export function SetupScreen({
  selectedAvatar,
  selectedBoss,
  onSelectAvatar,
  onSelectBoss,
  onStartDemo,
  onStartCustom,
  isLoading,
  errorMsg,
}: SetupScreenProps) {
  const [showCustom, setShowCustom] = useState(false)
  const [cvText, setCvText] = useState('')
  const [notionLog, setNotionLog] = useState('')

  const bossIndex = BOSS_LIST.indexOf(selectedBoss)
  const boss = BOSSES[selectedBoss]
  const avatar = PLAYER_AVATARS[selectedAvatar]
  const palette = ISLAND_PALETTES[selectedBoss]
  const canStartCustom = cvText.trim().length >= 30 && !isLoading

  function cycleBoss(delta: number) {
    const nextIdx = (bossIndex + delta + BOSS_LIST.length) % BOSS_LIST.length
    onSelectBoss(BOSS_LIST[nextIdx])
  }

  function handleLoadSample() {
    setCvText(DEMO_CV_TEXT)
    setNotionLog(DEMO_NOTION_DUMP)
  }

  return (
    <main className="interland-setup">
      {isLoading && <OrigamiLoader label="Recruiter is roasting your CV..." />}

      <header className="top-wordmark intro-wordmark">
        <span className="wordmark-sub">LARPATHON PRESENTS</span>
        <h1 className="wordmark-main">COOKED CV</h1>
      </header>

      {/* Interland World-Select Split Carousel */}
      <section className="world-carousel" aria-label="Select recruiter island">
        <button
          type="button"
          className="circle-nav nav-left intro-controls"
          onClick={() => cycleBoss(-1)}
          aria-label="Previous boss island"
        >
          ‹
        </button>

        <div key={selectedBoss} className="world-split world-enter">
          <div className="world-left">
            <div className="island-stage intro-island">
              <div className="island-float">
                <div className="island-boss-perch intro-boss-drop">
                  <img src={boss.portraitUrl} alt={boss.name} className="island-boss-sprite" />
                  <span className="island-boss-tag">{boss.archetype}</span>
                </div>
                <FloatingIsland bossId={selectedBoss} />
              </div>
            </div>
          </div>

          <div className="world-right">
            <div className="intro-copy">
              <div className="zone-kicker">
                ISLAND {bossIndex + 1} / {BOSS_LIST.length} · {boss.company.toUpperCase()}
              </div>
              <h2 className="zone-title">{ISLAND_NAMES[selectedBoss]}</h2>
              <p className="zone-boss-name">
                Boss: <strong>{boss.name}</strong> ({boss.role})
              </p>
              <p className="zone-tagline">{boss.tagline}</p>
            </div>

            {/* Playable Fighter Strip (Tech & Non-Tech) */}
            <div className="fighter-strip intro-controls" role="group" aria-label="Choose your fighter">
              <div className="fighter-strip-label">
                YOUR FIGHTER: <strong>{avatar.name}</strong> ({avatar.field})
              </div>
              <div className="fighter-pills">
                {AVATAR_LIST.map((id) => {
                  const p = PLAYER_AVATARS[id]
                  const active = id === selectedAvatar
                  return (
                    <button
                      key={id}
                      type="button"
                      className={`fighter-chip ${active ? 'is-active' : ''}`}
                      onClick={() => onSelectAvatar(id)}
                      aria-pressed={active}
                      title={`${p.name} — ${p.field}`}
                    >
                      <img src={p.portraitUrl} alt={p.name} className="chip-portrait" />
                      <span className="chip-meta">
                        <strong>{p.name.split(' ')[0]}</strong>
                        <small>{p.category}</small>
                      </span>
                    </button>
                  )
                })}
              </div>
            </div>

            <div className="cta-row intro-controls">
              <button
                type="button"
                className="btn-flat btn-zone"
                style={{ backgroundColor: palette.cta }}
                onClick={onStartDemo}
                disabled={isLoading}
              >
                PLAY DEMO
              </button>
              <button
                type="button"
                className="btn-flat btn-white"
                onClick={() => setShowCustom((v) => !v)}
                aria-expanded={showCustom}
              >
                {showCustom ? 'HIDE CUSTOM CV' : 'PASTE MY CV'}
              </button>
            </div>

            <div className="pagination-dots intro-controls" role="tablist" aria-label="Boss islands">
              {BOSS_LIST.map((id, i) => (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={id === selectedBoss}
                  aria-label={`${ISLAND_NAMES[id]} — ${BOSSES[id].name}`}
                  className={`page-dot ${id === selectedBoss ? 'is-current' : ''}`}
                  onClick={() => onSelectBoss(id)}
                >
                  <span className="sr-only">{i + 1}</span>
                </button>
              ))}
            </div>
          </div>
        </div>

        <button
          type="button"
          className="circle-nav nav-right intro-controls"
          onClick={() => cycleBoss(1)}
          aria-label="Next boss island"
        >
          ›
        </button>
      </section>

      {errorMsg && (
        <div className="scrim-alert" role="alert">
          {errorMsg}
        </div>
      )}

      {showCustom && (
        <section className="scrim-panel custom-drawer">
          <div className="scrim-head">
            <span>PASTE YOUR RESUME & NOTION / STREAK LOG (TECH OR NON-TECH)</span>
            <button type="button" className="btn-text-white" onClick={handleLoadSample}>
              Load Sample Dump
            </button>
          </div>
          <div className="custom-grid">
            <label className="field-light">
              <span>Your CV text</span>
              <textarea
                rows={5}
                value={cvText}
                onChange={(e) => setCvText(e.target.value)}
                placeholder="Paste your resume bullets here..."
                maxLength={6000}
              />
            </label>
            <label className="field-light">
              <span>Notion / Daily Streak Log (one build or win per line)</span>
              <textarea
                rows={5}
                value={notionLog}
                onChange={(e) => setNotionLog(e.target.value)}
                placeholder="[7d streak] Saved ₹12L/yr in vendor costs or cut API p95 by 60%..."
                maxLength={4000}
              />
            </label>
          </div>
          <div className="custom-footer">
            <span className="scrim-hint">
              {cvText.trim().length < 30 ? 'Paste at least 30 characters of CV text.' : 'Ready for live AI roast.'}
            </span>
            <button
              type="button"
              className="btn-flat btn-zone"
              style={{ backgroundColor: palette.cta }}
              disabled={!canStartCustom}
              onClick={() => onStartCustom(cvText, notionLog)}
            >
              ROAST MY CV LIVE
            </button>
          </div>
        </section>
      )}
    </main>
  )
}
