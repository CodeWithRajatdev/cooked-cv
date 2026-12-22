import { useEffect } from 'react'
import { BOSSES, PLAYER_AVATARS } from '../game/demoData'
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

function renderHearts(hp: number, maxHp: number): string[] {
  const total = 5
  const filled = Math.ceil((hp / maxHp) * total)
  return Array.from({ length: total }, (_, i) => (i < filled ? '❤️' : '🖤'))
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
  const hearts = renderHearts(state.playerHp, state.maxPlayerHp)
  const lastVerdict = state.lastOutcome?.verdict

  return (
    <main className={`battle-shell ${shakeKey > 0 ? 'do-shake' : ''}`} key={`shake-${shakeKey}`}>
      {critKey > 0 && (
        <div key={`crit-${critKey}`} className="crit-flash" aria-hidden="true">
          CRITICAL PROOF!
        </div>
      )}

      {/* Minecraft-Style Voxel Playground Arena */}
      <section className="voxel-stage" aria-label="Voxel battle playground">
        <div className="voxel-sky">
          <div className="voxel-hud-top">
            <div className="hud-unit">
              <div className="hud-meta">
                <span className="hud-name">{avatar.name.toUpperCase()}</span>
                <span className={`hud-num ${playerPct <= 30 ? 'accent-red' : 'accent-green'}`}>
                  {state.playerHp}/{state.maxPlayerHp} HP
                </span>
              </div>
              <div className="hearts-row" aria-label={`Hireability ${state.playerHp} out of ${state.maxPlayerHp}`}>
                {hearts.map((h, i) => (
                  <span key={i} className="pixel-heart" aria-hidden="true">
                    {h}
                  </span>
                ))}
              </div>
            </div>

            <div className="hud-center">
              <div className="patience-pill" title="Turns left before the recruiter hangs up">
                TORCHES: {'🔥'.repeat(state.patience)}
                {'⬛'.repeat(Math.max(0, state.maxPatience - state.patience))}
              </div>
              <div className="combo-pill">
                COMBO <strong>{state.combo}x</strong>
              </div>
              <span className={`mode-badge ${state.payload.source === 'live' ? 'mode-live' : ''}`}>
                {state.payload.source === 'live' ? 'LIVE AI' : 'DEMO'}
              </span>
              <button type="button" className="btn-link" onClick={onQuit}>
                Exit
              </button>
            </div>

            <div className="hud-unit">
              <div className="hud-meta">
                <span className="hud-name">{boss.name.toUpperCase()}</span>
                <span className="hud-num accent-red">
                  {state.bossHp}/{state.maxBossHp} HP
                </span>
              </div>
              <div className="hp-track" role="progressbar" aria-valuenow={state.bossHp} aria-valuemax={state.maxBossHp}>
                <div className="hp-fill hp-boss" style={{ width: `${bossPct}%` }} />
              </div>
            </div>
          </div>

          <div className="voxel-fighters">
            <div
              key={`p-${state.log.length}`}
              className={`fighter-slot fighter-player ${lastVerdict === 'crit' ? 'anim-lunge-right' : ''} ${lastVerdict === 'backfire' ? 'anim-hurt' : ''}`}
            >
              <img src={avatar.portraitUrl} alt={avatar.name} className="arena-sprite" />
              <div className="sprite-plate">{avatar.name}</div>
            </div>

            <div className="arena-center-callout">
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
                <div className="vs-badge">VS</div>
              )}
            </div>

            <div
              key={`b-${state.log.length}`}
              className={`fighter-slot fighter-boss ${lastVerdict === 'crit' ? 'anim-hurt' : ''} ${lastVerdict === 'backfire' ? 'anim-lunge-left' : ''}`}
            >
              <img src={boss.portraitUrl} alt={boss.name} className="arena-sprite" />
              <div className="sprite-plate plate-boss">
                {boss.name} ({boss.archetype})
              </div>
            </div>
          </div>
        </div>
        <div className="voxel-grass" aria-hidden="true" />
        <div className="voxel-dirt" aria-hidden="true" />
      </section>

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

      {/* Minecraft-Style Numbered Hotbar */}
      <section className="hotbar-section" aria-label="Proof of work hotbar">
        <div className="panel-head">
          <span>PROOF-OF-WORK HOTBAR (FROM YOUR NOTION / STREAK LOG)</span>
          <span className="hint-inline">Click slot or press 1–{availableCards.length}</span>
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
                <div className="card-foot">{used ? 'USED' : 'EQUIP →'}</div>
              </button>
            )
          })}
        </div>
      </section>
    </main>
  )
}
