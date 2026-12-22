import { useState } from 'react'
import { BOSSES, DEMO_CV_TEXT, DEMO_NOTION_DUMP, PLAYER_AVATARS } from '../game/demoData'
import type { BossId, PlayerAvatarId } from '../game/types'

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

  const avatar = PLAYER_AVATARS[selectedAvatar]
  const boss = BOSSES[selectedBoss]
  const canStartCustom = cvText.trim().length >= 30 && !isLoading

  function handleLoadSample() {
    setCvText(DEMO_CV_TEXT)
    setNotionLog(DEMO_NOTION_DUMP)
  }

  return (
    <main className="setup-shell">
      <header className="setup-header">
        <div className="kicker">LARPATHON // VOXEL CV BOSS FIGHT</div>
        <h1 className="title-display">
          COOKED <span className="accent-red">CV</span>
        </h1>
        <p className="subtitle">
          Pick your fighter (Tech or Non-Tech) and face an Indian recruiter boss in the voxel arena. Fight off live
          voice roasts using real proof from your daily build log.
        </p>
      </header>

      <section className="character-sheet" aria-label="Character sheet roster">
        <div className="tier-row">
          <div className="tier-label tier-s">
            <span>YOU</span>
            <small>FIGHTER</small>
          </div>
          <div className="roster-grid">
            {AVATAR_LIST.map((id) => {
              const p = PLAYER_AVATARS[id]
              const active = id === selectedAvatar
              return (
                <button
                  key={id}
                  type="button"
                  className={`roster-card ${active ? 'is-selected' : ''}`}
                  onClick={() => onSelectAvatar(id)}
                  aria-pressed={active}
                >
                  <img src={p.portraitUrl} alt={p.name} className="pixel-portrait" />
                  <div className="roster-info">
                    <div className="roster-name">{p.name}</div>
                    <div className="roster-sub">
                      <span className={`field-pill ${p.category === 'Tech' ? 'pill-tech' : 'pill-nontech'}`}>
                        {p.category}
                      </span>{' '}
                      {p.field}
                    </div>
                    <p className="roster-perk">{p.perk}</p>
                  </div>
                </button>
              )
            })}
          </div>
        </div>

        <div className="tier-row">
          <div className="tier-label tier-boss">
            <span>BOSS</span>
            <small>ROASTER</small>
          </div>
          <div className="roster-grid">
            {BOSS_LIST.map((id) => {
              const b = BOSSES[id]
              const active = id === selectedBoss
              return (
                <button
                  key={id}
                  type="button"
                  className={`roster-card boss-card ${active ? 'is-selected-boss' : ''}`}
                  onClick={() => onSelectBoss(id)}
                  aria-pressed={active}
                >
                  <img src={b.portraitUrl} alt={b.name} className="pixel-portrait" />
                  <div className="roster-info">
                    <div className="roster-name">{b.name}</div>
                    <div className="roster-sub">
                      <span className="field-pill pill-boss">{b.archetype}</span> {b.company}
                    </div>
                    <p className="roster-perk">{b.tagline}</p>
                  </div>
                </button>
              )
            })}
          </div>
        </div>
      </section>

      <section className="setup-actions">
        <div className="matchup-strip">
          <span>
            MATCHUP: <strong className="accent-green">{avatar.name}</strong> vs{' '}
            <strong className="accent-red">{boss.name}</strong>
          </span>
        </div>

        <div className="cta-row">
          <button type="button" className="btn btn-primary" onClick={onStartDemo} disabled={isLoading}>
            ENTER VOXEL ARENA (DEMO) →
          </button>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => setShowCustom((v) => !v)}
            aria-expanded={showCustom}
          >
            {showCustom ? 'HIDE CUSTOM CV' : 'PASTE MY OWN CV + NOTION LOG'}
          </button>
        </div>

        <p className="hint-line">
          Retro 8-bit BGM & voice start on click. Press hotbar keys <kbd>1</kbd>–<kbd>7</kbd> during the fight to play
          proof cards fast.
        </p>

        {errorMsg && (
          <div className="error-banner" role="alert">
            {errorMsg}
          </div>
        )}

        {showCustom && (
          <div className="custom-panel">
            <div className="custom-panel-head">
              <span>PASTE YOUR RESUME & DAILY LOG (ANY TECH OR NON-TECH FIELD)</span>
              <button type="button" className="btn-link" onClick={handleLoadSample}>
                Load Sample Dump
              </button>
            </div>
            <div className="custom-grid">
              <label className="field">
                <span>Your CV text (bullets or summary)</span>
                <textarea
                  rows={5}
                  value={cvText}
                  onChange={(e) => setCvText(e.target.value)}
                  placeholder="Paste your resume bullets here..."
                  maxLength={6000}
                />
              </label>
              <label className="field">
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
              <span className="hint-line">
                {cvText.trim().length < 30 ? 'Paste at least 30 characters of CV text to start.' : 'Ready to roast.'}
              </span>
              <button
                type="button"
                className="btn btn-primary"
                disabled={!canStartCustom}
                onClick={() => onStartCustom(cvText, notionLog)}
              >
                {isLoading ? 'RECRUITER IS READING YOUR CV...' : 'ROAST MY CV LIVE →'}
              </button>
            </div>
          </div>
        )}
      </section>
    </main>
  )
}
