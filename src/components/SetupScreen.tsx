import { useState } from 'react'
import { BOSSES, DEMO_CV_TEXT, DEMO_NOTION_DUMP } from '../game/demoData'
import type { BossId } from '../game/types'

interface SetupScreenProps {
  selectedBoss: BossId
  onSelectBoss: (id: BossId) => void
  onStartDemo: () => void
  onStartCustom: (cvText: string, notionLog: string) => void
  isLoading: boolean
  errorMsg: string | null
}

const BOSS_LIST: BossId[] = ['fintech', 'ai', 'bigtech']

export function SetupScreen({
  selectedBoss,
  onSelectBoss,
  onStartDemo,
  onStartCustom,
  isLoading,
  errorMsg,
}: SetupScreenProps) {
  const [showCustom, setShowCustom] = useState(false)
  const [cvText, setCvText] = useState('')
  const [notionLog, setNotionLog] = useState('')

  const boss = BOSSES[selectedBoss]
  const canStartCustom = cvText.trim().length >= 30 && !isLoading

  function handleLoadSample() {
    setCvText(DEMO_CV_TEXT)
    setNotionLog(DEMO_NOTION_DUMP)
  }

  return (
    <main className="setup-shell">
      <header className="setup-header">
        <div className="kicker">LARPATHON // TURN-BASED CV BOSS FIGHT</div>
        <h1 className="title-display">
          COOKED <span className="accent-red">CV</span>
        </h1>
        <p className="subtitle">
          An AI recruiter roasts your buzzword resume out loud. Fight back with real proof from your daily build log
          before their patience hits zero.
        </p>
      </header>

      <section className="boss-picker" aria-label="Choose your recruiter boss">
        <div className="section-label">1. PICK YOUR BOSS</div>
        <div className="boss-grid">
          {BOSS_LIST.map((id) => {
            const b = BOSSES[id]
            const active = id === selectedBoss
            return (
              <button
                key={id}
                type="button"
                className={`boss-option ${active ? 'is-selected' : ''}`}
                onClick={() => onSelectBoss(id)}
                aria-pressed={active}
              >
                <div className="boss-option-top">
                  <span className="boss-avatar" aria-hidden="true">
                    {b.avatarEmoji}
                  </span>
                  <div>
                    <div className="boss-name">{b.name}</div>
                    <div className="boss-role">
                      {b.role} · {b.company}
                    </div>
                  </div>
                </div>
                <p className="boss-tagline">{b.tagline}</p>
              </button>
            )
          })}
        </div>
      </section>

      <section className="setup-actions">
        <div className="section-label">2. ENTER THE ARENA</div>
        <div className="cta-row">
          <button type="button" className="btn btn-primary" onClick={onStartDemo} disabled={isLoading}>
            PLAY DEMO FIGHT vs {boss.name.toUpperCase()} →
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
          Demo mode runs instantly with zero setup. Audio starts on click. Press keys <kbd>1</kbd>–<kbd>7</kbd> during
          the fight to play cards fast.
        </p>

        {errorMsg && (
          <div className="error-banner" role="alert">
            {errorMsg}
          </div>
        )}

        {showCustom && (
          <div className="custom-panel">
            <div className="custom-panel-head">
              <span>PASTE YOUR RESUME & DAILY LOG</span>
              <button type="button" className="btn-link" onClick={handleLoadSample}>
                Load Sample Dump
              </button>
            </div>
            <div className="custom-grid">
              <label className="field">
                <span>Your CV text (bullets or summary)</span>
                <textarea
                  rows={6}
                  value={cvText}
                  onChange={(e) => setCvText(e.target.value)}
                  placeholder="Paste your resume bullets here..."
                  maxLength={6000}
                />
              </label>
              <label className="field">
                <span>Notion / Daily Streak Log (one build per line)</span>
                <textarea
                  rows={6}
                  value={notionLog}
                  onChange={(e) => setNotionLog(e.target.value)}
                  placeholder="[7d streak] Built Redis cache that cut API latency by 60%..."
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
                {isLoading ? 'RECRUITER IS READING YOUR CV...' : 'ROAST MY CV →'}
              </button>
            </div>
          </div>
        )}
      </section>
    </main>
  )
}
