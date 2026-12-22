import { useState } from 'react'
import { BOSSES, ISLAND_PALETTES, PLAYER_AVATARS } from '../game/demoData'
import { compileUpgradedCv } from '../game/engine'
import type { FightState } from '../game/types'

interface EndScreenProps {
  state: FightState
  onRematch: () => void
  onBackToMenu: () => void
}

export function EndScreen({ state, onRematch, onBackToMenu }: EndScreenProps) {
  const [copied, setCopied] = useState(false)
  const boss = BOSSES[state.payload.bossId]
  const avatar = PLAYER_AVATARS[state.playerAvatarId]
  const palette = ISLAND_PALETTES[state.payload.bossId]
  const won = state.status === 'won'
  const upgradedMd = compileUpgradedCv(state)
  const crits = state.log.filter((l) => l.verdict === 'crit').length
  const backfires = state.log.filter((l) => l.verdict === 'backfire').length

  function handleCopy() {
    navigator.clipboard.writeText(upgradedMd).then(() => {
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1800)
    })
  }

  function handleDownload() {
    const blob = new Blob([upgradedMd], { type: 'text/markdown;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `cooked-cv-${state.payload.bossId}.md`
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <main className="interland-end">
      <section className={`scrim-panel verdict-banner ${won ? 'banner-win' : 'banner-lose'}`}>
        <div className="verdict-portraits">
          <img src={avatar.portraitUrl} alt={avatar.name} className="arena-sprite" />
          <span className="vs-floating">{won ? 'CLEARED!' : 'COOKED'}</span>
          <img src={boss.portraitUrl} alt={boss.name} className="arena-sprite" />
        </div>
        <div className="zone-kicker">{won ? 'ISLAND CONQUERED // SHORTLISTED' : 'APPLICATION ARCHIVED'}</div>
        <h1 className="zone-title">{won ? 'FINE. SHORTLIST.' : 'WE ARE MOVING FORWARD.'}</h1>
        <p className="verdict-quote">
          {boss.name}: “{won ? boss.winLine : boss.loseLine}”
        </p>

        <div className="stats-row">
          <div className="stat-box">
            <span>HIREABILITY</span>
            <strong>{state.playerHp}/100</strong>
          </div>
          <div className="stat-box">
            <span>CRITICAL HITS</span>
            <strong>{crits}</strong>
          </div>
          <div className="stat-box">
            <span>BACKFIRES</span>
            <strong>{backfires}</strong>
          </div>
          <div className="stat-box">
            <span>TURNS LEFT</span>
            <strong>{state.patience}</strong>
          </div>
        </div>
      </section>

      {won ? (
        <section className="scrim-panel">
          <div className="scrim-head">
            <span>YOUR REWRITTEN RESUME ({boss.role})</span>
            <div className="export-btns">
              <button type="button" className="btn-flat btn-white btn-sm" onClick={handleCopy}>
                {copied ? 'COPIED ✓' : 'COPY .MD'}
              </button>
              <button
                type="button"
                className="btn-flat btn-zone btn-sm"
                style={{ backgroundColor: palette.cta }}
                onClick={handleDownload}
              >
                DOWNLOAD .MD
              </button>
            </div>
          </div>
          <pre className="cv-export">{upgradedMd}</pre>
        </section>
      ) : (
        <section className="scrim-panel rejection-email">
          <div className="email-head">
            <div>
              <strong>From:</strong> no-reply@{boss.company.toLowerCase().replace(/\s+/g, '')}.com
            </div>
            <div>
              <strong>Subject:</strong> Update on your {boss.role} application
            </div>
          </div>
          <p>
            Hi {state.payload.candidateName}, thank you for applying to {boss.company}. After reviewing your resume, we
            have decided to move forward with candidates who brought real metrics from their build log.
          </p>
          <p className="scrim-hint">Tip: Play high-streak proof cards that match {boss.name}&apos;s island.</p>
        </section>
      )}

      <div className="cta-row">
        <button
          type="button"
          className="btn-flat btn-zone"
          style={{ backgroundColor: palette.cta }}
          onClick={onRematch}
        >
          {won ? 'PLAY AGAIN' : 'REMATCH BOSS'}
        </button>
        <button type="button" className="btn-flat btn-white" onClick={onBackToMenu}>
          WORLD SELECT
        </button>
      </div>
    </main>
  )
}
