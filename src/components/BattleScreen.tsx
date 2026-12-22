import { useEffect } from 'react'
import { BOSSES } from '../game/demoData'
import { getActiveBullet } from '../game/engine'
import type { FightState, MemeTag } from '../game/types'
import { MemePopup } from './MemePopup'

interface BattleScreenProps {
  state: FightState
  onPlayCard: (cardId: string) => void
  onReplayVoice: (line: string) => void
  onQuit: () => void
  shakeKey: number
  critKey: number
}

export function BattleScreen({
  state,
  onPlayCard,
  onReplayVoice,
  onQuit,
  shakeKey,
  critKey,
}: BattleScreenProps) {
  const boss = BOSSES[state.payload.bossId]
  const activeBullet = getActiveBullet(state)
  const availableCards = state.payload.cards

  const currentLine = state.lastOutcome
    ? state.lastOutcome.line
    : activeBullet
      ? activeBullet.roast
      : boss.openingLine

  const currentMeme: MemeTag = state.lastOutcome
    ? state.lastOutcome.memeTag
    : activeBullet
      ? activeBullet.memeTag
      : 'BUZZWORD_OVERLOAD'

  const fixedCount = Object.keys(state.fixedBullets).length
  const totalBullets = state.payload.weakBullets.length

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.target instanceof HTMLTextAreaElement || e.target instanceof HTMLInputElement) return
      const num = Number(e.key)
      if (num >= 1 && num <= availableCards.length) {
        const card = availableCards[num - 1]
        if (card && !state.usedCardIds.includes(card.id)) {
          onPlayCard(card.id)
        }
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [availableCards, state.usedCardIds, onPlayCard])

  const bossPct = Math.round((state.bossHp / state.maxBossHp) * 100)
  const playerPct = Math.round((state.playerHp / state.maxPlayerHp) * 100)

  return (
    <main className={`battle-shell ${shakeKey > 0 ? 'do-shake' : ''}`} key={`shake-${shakeKey}`}>
      {critKey > 0 && (
        <div key={`crit-${critKey}`} className="crit-flash" aria-hidden="true">
          SUPER EFFECTIVE!
        </div>
      )}

      <header className="hud-bar">
        <div className="hud-unit">
          <div className="hud-meta">
            <span className="hud-name">
              {boss.avatarEmoji} {boss.name.toUpperCase()} ({boss.company})
            </span>
            <span className="hud-num accent-red">
              {state.bossHp}/{state.maxBossHp} SKEPTICISM
            </span>
          </div>
          <div className="hp-track" role="progressbar" aria-valuenow={state.bossHp} aria-valuemax={state.maxBossHp}>
            <div className="hp-fill hp-boss" style={{ width: `${bossPct}%` }} />
          </div>
        </div>

        <div className="hud-center">
          <div className="patience-pill" title="Turns left before the recruiter hangs up">
            PATIENCE: <strong>{state.patience}</strong>/{state.maxPatience}
          </div>
          <div className="combo-pill">
            STREAK COMBO: <strong>{state.combo}x</strong>
          </div>
          {state.payload.source === 'demo' && <span className="mode-badge">DEMO ARENA</span>}
          {state.payload.source === 'live' && <span className="mode-badge mode-live">LIVE AI</span>}
          <button type="button" className="btn-link" onClick={onQuit}>
            Exit
          </button>
        </div>

        <div className="hud-unit">
          <div className="hud-meta">
            <span className="hud-name">YOUR HIREABILITY</span>
            <span className={`hud-num ${playerPct <= 30 ? 'accent-red' : 'accent-green'}`}>
              {state.playerHp}/{state.maxPlayerHp} HP
            </span>
          </div>
          <div
            className="hp-track"
            role="progressbar"
            aria-valuenow={state.playerHp}
            aria-valuemax={state.maxPlayerHp}
          >
            <div className="hp-fill hp-player" style={{ width: `${playerPct}%` }} />
          </div>
        </div>
      </header>

      <section className="arena-mid">
        <div className="cv-column">
          <div className="panel-head">
            <span>
              YOUR CV UNDER FIRE ({fixedCount}/{totalBullets} BULLETS FIXED)
            </span>
            <span className="roast-score">INITIAL SCORE: {state.payload.roastScore}/100</span>
          </div>

          <ul className="bullet-list">
            {state.payload.weakBullets.map((b, idx) => {
              const fixedText = state.fixedBullets[b.id]
              const isCurrent = !fixedText && idx === state.activeBulletIndex
              return (
                <li
                  key={b.id}
                  className={`cv-bullet ${isCurrent ? 'is-target' : ''} ${fixedText ? 'is-fixed' : ''}`}
                >
                  {fixedText ? (
                    <>
                      <span className="bullet-tag tag-fixed">REWRITTEN</span>
                      <div className="bullet-strike">{b.original}</div>
                      <div className="bullet-new">{fixedText}</div>
                    </>
                  ) : (
                    <>
                      <span className={`bullet-tag ${isCurrent ? 'tag-target' : 'tag-weak'}`}>
                        {isCurrent ? 'UNDER ATTACK' : 'WEAK BULLET'}
                      </span>
                      <div className="bullet-text">{b.original}</div>
                    </>
                  )}
                </li>
              )
            })}
          </ul>
        </div>

        <div className="boss-column">
          <div
            className={`roast-box ${state.lastOutcome ? `verdict-${state.lastOutcome.verdict}` : 'verdict-roast'}`}
          >
            <div className="roast-box-head">
              <span>{boss.name.toUpperCase()} SAYS:</span>
              <button
                type="button"
                className="btn-link"
                onClick={() => onReplayVoice(currentLine)}
                aria-label="Replay voice line"
              >
                🔊 Replay
              </button>
            </div>
            <p className="roast-quote">{currentLine}</p>
            {state.lastOutcome && (
              <div className="outcome-strip">
                {state.lastOutcome.verdict === 'crit' && (
                  <span className="accent-green">
                    CRITICAL HIT! −{state.lastOutcome.bossDamage} Boss HP · +{state.lastOutcome.playerHeal} Hireability
                  </span>
                )}
                {state.lastOutcome.verdict === 'hit' && (
                  <span className="accent-yellow">
                    GLANCING HIT (−{state.lastOutcome.bossDamage} Boss HP). Play stronger proof to rewrite the bullet.
                  </span>
                )}
                {state.lastOutcome.verdict === 'backfire' && (
                  <span className="accent-red">
                    BACKFIRE! −{state.lastOutcome.playerDamage} Hireability HP · Streak combo reset!
                  </span>
                )}
              </div>
            )}
          </div>

          <MemePopup tag={currentMeme} keyId={`${state.log.length}-${currentMeme}`} />
        </div>
      </section>

      <section className="hand-section" aria-label="Proof of work cards">
        <div className="panel-head">
          <span>PICK A PROOF CARD FROM YOUR NOTION / STREAK LOG TO COUNTER</span>
          <span className="hint-inline">Click a card or press 1–{availableCards.length}</span>
        </div>
        <div className="card-hand">
          {availableCards.map((card, index) => {
            const used = state.usedCardIds.includes(card.id)
            return (
              <button
                key={card.id}
                type="button"
                className={`proof-card ${used ? 'is-used' : ''} ${card.streakDays >= 7 ? 'is-hot' : ''}`}
                disabled={used || state.status !== 'playing'}
                onClick={() => onPlayCard(card.id)}
              >
                <div className="card-top">
                  <span className="card-key">{index + 1}</span>
                  <span className="card-source">{card.source}</span>
                  <span className={`card-streak ${card.streakDays === 0 ? 'streak-zero' : ''}`}>
                    {card.streakDays > 0 ? `🔥 ${card.streakDays}d` : '0d'}
                  </span>
                </div>
                <div className="card-title">{card.title}</div>
                <div className="card-foot">{used ? 'PLAYED' : 'PLAY PROOF →'}</div>
              </button>
            )
          })}
        </div>
      </section>
    </main>
  )
}
