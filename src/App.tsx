import { useCallback, useState } from 'react'
import { BattleScreen } from './components/BattleScreen'
import { EndScreen } from './components/EndScreen'
import { SetupScreen } from './components/SetupScreen'
import { getMuted, playSfx, setMuted, speakLine, stopVoice, unlockAudio } from './game/audio'
import { BOSSES, DEMO_PAYLOADS } from './game/demoData'
import { createFight, getActiveBullet, playCard } from './game/engine'
import type { BossId, FightState, RoastPayload } from './game/types'

export default function App() {
  const [selectedBoss, setSelectedBoss] = useState<BossId>('fintech')
  const [fight, setFight] = useState<FightState | null>(null)
  const [muted, setMutedState] = useState(getMuted())
  const [isLoading, setIsLoading] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [shakeKey, setShakeKey] = useState(0)
  const [critKey, setCritKey] = useState(0)

  function toggleMute() {
    const next = !muted
    setMuted(next)
    setMutedState(next)
  }

  function startWithPayload(payload: RoastPayload) {
    unlockAudio()
    const fresh = createFight(payload)
    setFight(fresh)
    setErrorMsg(null)
    playSfx('boom')
    const firstBullet = getActiveBullet(fresh)
    const line = firstBullet ? firstBullet.roast : BOSSES[payload.bossId].openingLine
    speakLine(line, firstBullet?.voiceUrl)
  }

  function handleStartDemo() {
    startWithPayload(DEMO_PAYLOADS[selectedBoss])
  }

  async function handleStartCustom(cvText: string, notionLog: string) {
    unlockAudio()
    setIsLoading(true)
    setErrorMsg(null)
    try {
      const res = await fetch('/api/roast', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ bossId: selectedBoss, cvText, notionLog }),
      })
      if (!res.ok) throw new Error(`Roast API returned ${res.status}`)
      const payload = (await res.json()) as RoastPayload
      startWithPayload(payload)
    } catch {
      setErrorMsg('Live AI roast unavailable right now — loaded the offline demo fight instead.')
      startWithPayload(DEMO_PAYLOADS[selectedBoss])
    } finally {
      setIsLoading(false)
    }
  }

  const handlePlayCard = useCallback((cardId: string) => {
    setFight((prev) => {
      if (!prev || prev.status !== 'playing') return prev
      const next = playCard(prev, cardId)
      const outcome = next.lastOutcome
      if (!outcome) return next

      if (outcome.verdict === 'crit') {
        playSfx('crit')
        setCritKey((k) => k + 1)
      } else if (outcome.verdict === 'backfire') {
        playSfx('trombone')
        setShakeKey((k) => k + 1)
      } else {
        playSfx('click')
      }

      if (next.status === 'won') {
        playSfx('win')
        speakLine(BOSSES[next.payload.bossId].winLine)
      } else if (next.status === 'lost') {
        playSfx('lose')
        speakLine(BOSSES[next.payload.bossId].loseLine)
      } else {
        speakLine(outcome.line)
      }
      return next
    })
  }, [])

  function handleRematch() {
    if (!fight) return
    startWithPayload(fight.payload)
  }

  function handleQuit() {
    stopVoice()
    setFight(null)
  }

  return (
    <div className="app-root">
      <button
        type="button"
        className="mute-fab"
        onClick={toggleMute}
        aria-pressed={muted}
        aria-label={muted ? 'Unmute audio' : 'Mute audio'}
      >
        {muted ? '🔇 MUTED' : '🔊 SOUND ON'}
      </button>

      {!fight && (
        <SetupScreen
          selectedBoss={selectedBoss}
          onSelectBoss={(id) => {
            playSfx('click')
            setSelectedBoss(id)
          }}
          onStartDemo={handleStartDemo}
          onStartCustom={handleStartCustom}
          isLoading={isLoading}
          errorMsg={errorMsg}
        />
      )}

      {fight && fight.status === 'playing' && (
        <BattleScreen
          state={fight}
          onPlayCard={handlePlayCard}
          onReplayVoice={(line) => speakLine(line)}
          onQuit={handleQuit}
          shakeKey={shakeKey}
          critKey={critKey}
        />
      )}

      {fight && fight.status !== 'playing' && (
        <EndScreen state={fight} onRematch={handleRematch} onBackToMenu={handleQuit} />
      )}
    </div>
  )
}
