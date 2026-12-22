import { useState } from 'react'
import { BOSSES, PLAYER_AVATARS } from '../game/demoData'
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
    <main className="end-shell">
      <section className={`verdict-banner ${won ? 'banner-win' : 'banner-lose'}`}>
        <div className="verdict-portraits">
          <img src={avatar.portraitUrl} alt={avatar.name} className="pixel-portrait" />
          <span className="vs-badge">{won ? 'WINS' : 'COOKED'}</span>
          <img src={boss.portraitUrl} alt={boss.name} className="pixel-portrait" />
        </div>
        <div className="kicker">{won ? 'BOSS DEFEATED // SHORTLISTED' : 'COOKED // APPLICATION ARCHIVED'}</div>
        <h1 className="title-display">{won ? 'FINE. SHORTLIST.' : 'WE ARE MOVING FORWARD.'}</h1>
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
            <span>TORCHES LEFT</span>
            <strong>{state.patience}</strong>
          </div>
        </div>
      </section>

      {won ? (
        <section className="export-panel">
          <div className="panel-head">
            <span>YOUR REWRITTEN, PROOF-BACKED RESUME ({boss.role})</span>
            <div className="export-btns">
              <button type="button" className="btn btn-secondary btn-sm" onClick={handleCopy}>
                {copied ? 'COPIED ✓' : 'COPY MARKDOWN'}
              </button>
              <button type="button" className="btn btn-primary btn-sm" onClick={handleDownload}>
                DOWNLOAD .MD
              </button>
            </div>
          </div>
          <pre className="cv-export">{upgradedMd}</pre>
        </section>
      ) : (
        <section className="rejection-email">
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
          <p className="hint-line">Tip: Play high-streak proof cards that match {boss.name}&apos;s domain.</p>
        </section>
      )}

      <div className="cta-row">
        <button type="button" className="btn btn-primary" onClick={onRematch}>
          {won ? 'FIGHT AGAIN' : 'REMATCH BOSS →'}
        </button>
        <button type="button" className="btn btn-secondary" onClick={onBackToMenu}>
          CHARACTER SHEET / NEW CV
        </button>
      </div>
    </main>
  )
}
