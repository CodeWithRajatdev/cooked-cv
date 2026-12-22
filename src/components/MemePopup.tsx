import type { MemeTag } from '../game/types'

interface MemeConfig {
  top: string
  bottom: string
  badge: string
  tone: 'danger' | 'crit' | 'warn'
  imageUrl: string
  alt: string
}

const MEMES: Record<MemeTag, MemeConfig> = {
  BUZZWORD_OVERLOAD: {
    top: 'BRO WROTE "SCALABLE"',
    bottom: 'FOR A LOCALHOST APP',
    badge: 'BUZZWORD ALERT',
    tone: 'danger',
    imageUrl: '/assets/memes/meme-buzzword.jpg',
    alt: 'Skeptical side-eye pixel puppet staring at buzzword errors',
  },
  NO_METRICS: {
    top: '"IMPROVED PERFORMANCE"',
    bottom: 'SOURCE: TRUST ME BRO',
    badge: 'ZERO METRICS',
    tone: 'danger',
    imageUrl: '/assets/memes/meme-buzzword.jpg',
    alt: 'Skeptical pixel puppet judging missing metrics',
  },
  TUTORIAL_HELL: {
    top: 'WATCHED 6HR COURSE AT 2X',
    bottom: 'SHIPPED ZERO LINES',
    badge: 'TUTORIAL HELL',
    tone: 'danger',
    imageUrl: '/assets/memes/meme-clown.svg',
    alt: 'Pixel clown with headphones watching endless tutorials',
  },
  STREAK_BROKEN: {
    top: '0-DAY BUILD STREAK',
    bottom: '4 HRS COLOR-CODING NOTION',
    badge: 'STREAK BROKEN',
    tone: 'danger',
    imageUrl: '/assets/memes/meme-clown.svg',
    alt: 'Pixel clown with broken streak chain',
  },
  WRONG_DOMAIN: {
    top: 'BRINGING A TODO APP',
    bottom: 'TO A PRODUCTION BOSS FIGHT',
    badge: 'WRONG DOMAIN',
    tone: 'warn',
    imageUrl: '/assets/memes/meme-buzzword.jpg',
    alt: 'Side-eye pixel reaction for wrong domain',
  },
  FINTECH_CRIT: {
    top: 'ACTUAL METRICS DETECTED',
    bottom: 'SUPER EFFECTIVE HIT!',
    badge: 'CRITICAL PROOF',
    tone: 'crit',
    imageUrl: '/assets/memes/meme-crit.jpg',
    alt: 'Pixel gigachad blasting boss with green laser eyes',
  },
  REDEMPTION: {
    top: 'RECEIPTS FROM THE LOG',
    bottom: 'RECRUITER SPEECHLESS',
    badge: 'REDEMPTION',
    tone: 'crit',
    imageUrl: '/assets/memes/meme-crit.jpg',
    alt: 'Pixel hero landing a critical proof hit',
  },
  REJECTED: {
    top: 'UNFORTUNATELY...',
    bottom: 'MOVING FORWARD WITH OTHERS',
    badge: 'AUTO-REJECTED',
    tone: 'danger',
    imageUrl: '/assets/memes/meme-rejected.svg',
    alt: 'Flaming resume flying into a pixel trash bin',
  },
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
      <div className="meme-media-wrap">
        <img src={meme.imageUrl} alt={meme.alt} className="meme-img" />
        <span className="meme-caption meme-caption-top">{meme.top}</span>
        <span className="meme-caption meme-caption-bottom">{meme.bottom}</span>
      </div>
    </aside>
  )
}
