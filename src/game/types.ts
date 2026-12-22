export type BossId = 'hr' | 'tech' | 'nontech' | 'knowitall'

export type PlayerAvatarId = 'rahul' | 'neha' | 'aarav' | 'meera'

export type MemeTag =
  | 'BUZZWORD_OVERLOAD'
  | 'NO_METRICS'
  | 'TUTORIAL_HELL'
  | 'STREAK_BROKEN'
  | 'WRONG_DOMAIN'
  | 'FINTECH_CRIT'
  | 'REDEMPTION'
  | 'REJECTED'

export interface BossProfile {
  id: BossId
  name: string
  archetype: string
  role: string
  company: string
  tier: 'S' | 'A' | 'B'
  tagline: string
  openingLine: string
  winLine: string
  loseLine: string
  accent: string
  portraitUrl: string
}

export interface PlayerAvatar {
  id: PlayerAvatarId
  name: string
  field: string
  category: 'Tech' | 'Non-Tech'
  tier: 'S' | 'A'
  perk: string
  portraitUrl: string
}

export interface WeakBullet {
  id: string
  original: string
  roast: string
  memeTag: MemeTag
  damage: number
  voiceUrl?: string
}

export interface ProofCard {
  id: string
  title: string
  source: 'Notion' | 'GitHub' | 'Daily Log'
  streakDays: number
  fitScore: number
  countersBulletId: string | null
  damageToBoss: number
  backfireDamage: number
  counterRoast: string
  rewrittenBullet: string
  memeTag: MemeTag
}

export interface RoastPayload {
  source: 'demo' | 'live'
  bossId: BossId
  roastScore: number
  candidateName: string
  originalCv: string
  weakBullets: WeakBullet[]
  cards: ProofCard[]
}

export type TurnVerdict = 'crit' | 'hit' | 'backfire'

export interface TurnOutcome {
  verdict: TurnVerdict
  cardTitle: string
  bulletId: string
  bossDamage: number
  playerDamage: number
  playerHeal: number
  comboAfter: number
  line: string
  memeTag: MemeTag
  rewrittenBullet: string | null
}

export type FightStatus = 'playing' | 'won' | 'lost'

export interface FightState {
  payload: RoastPayload
  playerAvatarId: PlayerAvatarId
  status: FightStatus
  playerHp: number
  maxPlayerHp: number
  bossHp: number
  maxBossHp: number
  patience: number
  maxPatience: number
  combo: number
  activeBulletIndex: number
  fixedBullets: Record<string, string>
  usedCardIds: string[]
  lastOutcome: TurnOutcome | null
  log: TurnOutcome[]
}
