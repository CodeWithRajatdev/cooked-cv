import { useEffect } from 'react'
import { BOSSES, ISLAND_PALETTES, PLAYER_AVATARS } from '../game/demoData'
import { getActiveBullet } from '../game/engine'
import type { FightState, MemeTag } from '../game/types'
import { FloatingIsland } from './FloatingIsland'
import { MemePopup } from './MemePopup'

interface BattleScreenProps {
  state: FightState
  onPlayCard: (cardId: string) => void
  onReplayVoice: (line: string) => void
  onQuit: () => void
  shakeKey: number
  critKey: number
}

function renderHearts(hp: number, maxHp: number): string[] {
  const total = 5
  const filled = Math.ceil((hp / maxHp) * total)
  return Array.from({ length: total }, (_, i) => (i < filled ? '❤️' : '🤍'))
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
  const avatar = PLAYER_AVATARS[state.playerAvatarId]
  const palette = ISLAND_PALETTES[state.payload.bossId]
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
  const hearts = renderHearts(state.playerHp, state.maxPlayerHp)
  const lastVerdict = state.lastOutcome?.verdict

  return (
    <main className={`interland-battle ${shakeKey > 0 ? 'do-shake' : ''}`} key={`shake-${shakeKey}`}>
      {critKey > 0 && (
        <div key={`crit-${critKey}`} className="crit-flash" aria-hidden="true">
          CRITICAL PROOF!
        </div>
      )}

      {/* Cardless Floating Interland HUD */}
      <header className="floating-hud">
        <div className="hud-score-block">
          <span className="hud-tiny-label">{avatar.name.toUpperCase()}</span>
          <div className="hud-big-num">{String(state.playerHp).padStart(3, '0')}</div>
          <div className="hearts-row" aria-label={`Hireability ${state.playerHp} out of ${state.maxPlayerHp}`}>
            {hearts.map((h, i) => (
              <span key={i} aria-hidden="true">
                {h}
              </span>
            ))}
          </div>
        </div>

        <div className="hud-mid-anchor">
          <div className="hud-brand-row">
            <button type="button" className="circle-nav circle-sm" onClick={onQuit} aria-label="Exit to islands">
              ✕
            </button>
            <span className="hud-wordmark">COOKED CV</span>
            <span className={`mode-pill ${state.payload.source === 'live' ? 'is-live' : ''}`}>
              {state.payload.source === 'live' ? 'LIVE AI' : 'DEMO'}
            </span>
          </div>
          <div className="hud-sub-stats">
            <span>
              TURNS: {'🔥'.repeat(state.patience)}
              {'○'.repeat(Math.max(0, state.maxPatience - state.patience))}
            </span>
            <span>COMBO {state.combo}x</span>
          </div>
        </div>

        <div className="hud-score-block hud-right">
          <span className="hud-tiny-label">{boss.name.toUpperCase()} HP</span>
          <div className="hud-big-num">{String(state.bossHp).padStart(3, '0')}</div>
          <div className="boss-bar-track" role="progressbar" aria-valuenow={state.bossHp} aria-valuemax={state.maxBossHp}>
            <div className="boss-bar-fill" style={{ width: `${bossPct}%`, backgroundColor: palette.cta }} />
          </div>
        </div>
      </header>

      {/* Floating Island Battleground */}
      <section className="battle-island-arena" aria-label="Floating island battleground">
        <div className="island-backdrop-wrap island-float">
          <FloatingIsland bossId={state.payload.bossId} compact />
        </div>

        <div className="arena-fighters-layer">
          <div
            key={`p-${state.log.length}`}
            className={`fighter-slot ${lastVerdict === 'crit' ? 'anim-lunge-right' : ''} ${lastVerdict === 'backfire' ? 'anim-hurt' : ''}`}
          >
            <img src={avatar.portraitUrl} alt={avatar.name} className="arena-sprite" />
            <span className="sprite-label">{avatar.name}</span>
          </div>

          <div className="arena-callout-slot">
            {state.lastOutcome ? (
              <div
                key={`dmg-${state.log.length}`}
                className={`floating-callout callout-${state.lastOutcome.verdict}`}
              >
                {state.lastOutcome.verdict === 'crit' && `−${state.lastOutcome.bossDamage} CRIT!`}
                {state.lastOutcome.verdict === 'hit' && `−${state.lastOutcome.bossDamage} HIT`}
                {state.lastOutcome.verdict === 'backfire' && `−${state.lastOutcome.playerDamage} BACKFIRE!`}
              </div>
            ) : (
              <span className="vs-floating">VS</span>
            )}
          </div>

          <div
            key={`b-${state.log.length}`}
            className={`fighter-slot ${lastVerdict === 'crit' ? 'anim-hurt' : ''} ${lastVerdict === 'backfire' ? 'anim-lunge-left' : ''}`}
          >
            <img src={boss.portraitUrl} alt={boss.name} className="arena-sprite" />
            <span className="sprite-label label-boss">{boss.name}</span>
          </div>
        </div>
      </section>

      {/* Soft Translucent Cobalt Scrim: CV Bullets + Roast + Meme */}
      <section className="battle-grid">
        <div className="scrim-panel">
          <div className="scrim-head">
            <span>
              CV UNDER FIRE ({fixedCount}/{totalBullets} FIXED)
            </span>
            <span>INITIAL SCORE {state.payload.roastScore}/100</span>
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
          <div className={`scrim-panel roast-card verdict-${state.lastOutcome?.verdict ?? 'roast'}`}>
            <div className="scrim-head">
              <span>{boss.name.toUpperCase()} SAYS</span>
              <button type="button" className="btn-text-white" onClick={() => onReplayVoice(currentLine)}>
                🔊 Replay
              </button>
            </div>
            <p className="roast-quote">{currentLine}</p>
            {state.lastOutcome && (
              <div className="outcome-strip">
                {state.lastOutcome.verdict === 'crit' && (
                  <span className="tone-good">
                    CRITICAL HIT! −{state.lastOutcome.bossDamage} Boss HP · +{state.lastOutcome.playerHeal} HP
                  </span>
                )}
                {state.lastOutcome.verdict === 'hit' && (
                  <span className="tone-warn">
                    GLANCING HIT (−{state.lastOutcome.bossDamage} Boss HP). Play stronger proof to rewrite.
                  </span>
                )}
                {state.lastOutcome.verdict === 'backfire' && (
                  <span className="tone-bad">
                    BACKFIRE! −{state.lastOutcome.playerDamage} HP · Streak combo reset!
                  </span>
                )}
              </div>
            )}
          </div>

          <MemePopup tag={currentMeme} keyId={`${state.log.length}-${currentMeme}`} />
        </div>
      </section>

      {/* Proof-of-Work Card Deck (Keys 1–7) */}
      <section className="scrim-panel deck-bar" aria-label="Proof of work cards">
        <div className="scrim-head">
          <span>PLAY PROOF FROM YOUR NOTION / STREAK LOG</span>
          <span>CLICK OR PRESS 1–{availableCards.length}</span>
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
                <div className="card-foot">{used ? 'PLAYED' : 'COUNTER →'}</div>
              </button>
            )
          })}
        </div>
      </section>
    </main>
  )
}
