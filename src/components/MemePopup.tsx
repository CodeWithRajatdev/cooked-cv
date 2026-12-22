import type { MemeTag } from '../game/types'

interface MemeConfig {
  top: string
  bottom: string
  badge: string
  tone: 'danger' | 'crit' | 'warn'
  face: 'skull' | 'clown' | 'sideeye' | 'fire' | 'stamp' | 'bin'
}

const MEMES: Record<MemeTag, MemeConfig> = {
  BUZZWORD_OVERLOAD: {
    top: 'BRO WROTE "SCALABLE"',
    bottom: 'FOR A LOCALHOST APP',
    badge: 'BUZZWORD ALERT',
    tone: 'danger',
    face: 'sideeye',
  },
  NO_METRICS: {
    top: '"IMPROVED PERFORMANCE"',
    bottom: 'SOURCE: TRUST ME BRO',
    badge: 'ZERO METRICS',
    tone: 'danger',
    face: 'skull',
  },
  TUTORIAL_HELL: {
    top: 'WATCHED 6HR COURSE AT 2X',
    bottom: 'SHIPPED ZERO LINES',
    badge: 'TUTORIAL HELL',
    tone: 'danger',
    face: 'clown',
  },
  STREAK_BROKEN: {
    top: '0-DAY BUILD STREAK',
    bottom: '4 HRS COLOR-CODING NOTION',
    badge: 'STREAK BROKEN',
    tone: 'danger',
    face: 'clown',
  },
  WRONG_DOMAIN: {
    top: 'BRINGING A TODO APP',
    bottom: 'TO A PRODUCTION BOSS FIGHT',
    badge: 'WRONG DOMAIN',
    tone: 'warn',
    face: 'sideeye',
  },
  FINTECH_CRIT: {
    top: 'ACTUAL METRICS DETECTED',
    bottom: 'SUPER EFFECTIVE HIT',
    badge: 'CRITICAL PROOF',
    tone: 'crit',
    face: 'fire',
  },
  REDEMPTION: {
    top: 'RECEIPTS FROM THE LOG',
    bottom: 'RECRUITER SPEECHLESS',
    badge: 'REDEMPTION',
    tone: 'crit',
    face: 'stamp',
  },
  REJECTED: {
    top: 'UNFORTUNATELY...',
    bottom: 'MOVING FORWARD WITH OTHERS',
    badge: 'AUTO-REJECTED',
    tone: 'danger',
    face: 'bin',
  },
}

const FACE_EMOJI: Record<MemeConfig['face'], string> = {
  skull: '💀',
  clown: '🤡',
  sideeye: '👀',
  fire: '🔥',
  stamp: '✅',
  bin: '🗑️',
}

interface MemePopupProps {
  tag: MemeTag
  keyId: string
}

export function MemePopup({ tag, keyId }: MemePopupProps) {
  const meme = MEMES[tag]
  return (
    <aside key={keyId} className={`meme-card meme-${meme.tone}`} aria-live="polite">
      <div className="meme-badge">{meme.badge}</div>
      <div className="meme-stage">
        <span className="meme-top">{meme.top}</span>
        <span className="meme-face" aria-hidden="true">
          {FACE_EMOJI[meme.face]}
        </span>
        <span className="meme-bottom">{meme.bottom}</span>
      </div>
    </aside>
  )
}
