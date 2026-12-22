import { useCallback, useState } from 'react'
import { BattleScreen } from './components/BattleScreen'
import { EndScreen } from './components/EndScreen'
import { SetupScreen } from './components/SetupScreen'
import { SkyBackdrop } from './components/SkyBackdrop'
import {
  getBgmMuted,
  getMuted,
  playSfx,
  setBgmMuted,
  setMuted,
  speakLine,
  startBgm,
  stopBgm,
  stopVoice,
  unlockAudio,
} from './game/audio'
import { BOSSES, DEMO_PAYLOADS } from './game/demoData'
import { createFight, getActiveBullet, playCard } from './game/engine'
import type { BossId, FightState, PlayerAvatarId, RoastPayload } from './game/types'

export default function App() {
  const [selectedAvatar, setSelectedAvatar] = useState<PlayerAvatarId>('rahul')
  const [selectedBoss, setSelectedBoss] = useState<BossId>('tech')
  const [fight, setFight] = useState<FightState | null>(null)
  const [muted, setMutedState] = useState(getMuted())
  const [bgmMuted, setBgmMutedState] = useState(getBgmMuted())
  const [isLoading, setIsLoading] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [shakeKey, setShakeKey] = useState(0)
  const [critKey, setCritKey] = useState(0)

  function toggleMute() {
    const next = !muted
    setMuted(next)
    setMutedState(next)
  }

  function toggleBgm() {
    const next = !bgmMuted
    setBgmMuted(next)
    setBgmMutedState(next)
  }

  function startWithPayload(payload: RoastPayload) {
    unlockAudio()
    const fresh = createFight(payload, selectedAvatar)
    setFight(fresh)
    window.scrollTo(0, 0)
    setErrorMsg(null)
    startBgm()
    playSfx('boom')
    const firstBullet = getActiveBullet(fresh)
    const line = firstBullet ? firstBullet.roast : BOSSES[payload.bossId].openingLine
    speakLine(line, firstBullet?.voiceUrl, payload.source === 'live')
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
      setErrorMsg('Live AI roast unavailable right now — loaded the offline demo island instead.')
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

      const live = next.payload.source === 'live'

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
        stopBgm()
        playSfx('win')
        speakLine(BOSSES[next.payload.bossId].winLine, undefined, live)
      } else if (next.status === 'lost') {
        stopBgm()
        playSfx('lose')
        speakLine(BOSSES[next.payload.bossId].loseLine, undefined, live)
      } else {
        speakLine(outcome.line, undefined, live)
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
    stopBgm()
    setFight(null)
    window.scrollTo(0, 0)
  }

  return (
    <div className="app-root">
      <SkyBackdrop />

      <div className="global-chrome">
        <button
          type="button"
          className="chrome-btn"
          onClick={toggleBgm}
          aria-pressed={bgmMuted}
          aria-label={bgmMuted ? 'Turn music on' : 'Turn music off'}
        >
          {bgmMuted ? '🎵 Music Off' : '🎵 Music On'}
        </button>
        <button
          type="button"
          className="chrome-btn"
          onClick={toggleMute}
          aria-pressed={muted}
          aria-label={muted ? 'Unmute audio' : 'Mute audio'}
        >
          {muted ? '🔇 Muted' : '🔊 Sound On'}
        </button>
      </div>

      {!fight && (
        <SetupScreen
          selectedAvatar={selectedAvatar}
          selectedBoss={selectedBoss}
          onSelectAvatar={(id) => {
            playSfx('click')
            setSelectedAvatar(id)
          }}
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
          onReplayVoice={(line) => speakLine(line, undefined, fight.payload.source === 'live')}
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
