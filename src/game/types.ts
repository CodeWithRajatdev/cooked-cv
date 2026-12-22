export type BossId = 'tech' | 'hr' | 'nontech' | 'knowitall'

export type DuckAgentId = 'sync' | 'grind' | 'match1' | 'match2' | 'match3' | 'boss' | 'forge'

export type DuckState = 'IDLE' | 'WALKING' | 'WORKING' | 'HANDOFF' | 'SLACKING'

export type BgmTrack = 'lofi' | 'rush' | 'funk'

export type MemeTag =
  | 'BUZZWORD_OVERLOAD'
  | 'NO_METRICS'
  | 'TUTORIAL_HELL'
  | 'STREAK_BROKEN'
  | 'WRONG_DOMAIN'
  | 'FINTECH_CRIT'
  | 'REDEMPTION'
  | 'REJECTED'

export interface RoleBrief {
  id: BossId
  label: string
  bossName: string
  company: string
  tagline: string
  winLine: string
  loseLine: string
  accent: string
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
  podId: 'match1' | 'match2' | 'match3'
  cardTitle: string
  bulletId: string
  progressGain: number
  impatienceGain: number
  comboAfter: number
  line: string
  memeTag: MemeTag
  rewrittenBullet: string | null
}

export interface DuckAgentInfo {
  id: DuckAgentId
  name: string
  station: string
  spriteUrl: string
  state: DuckState
  statusText: string
  bubble: string | null
  lastScore: number | null
  lastRoast: string | null
}

export type OfficePhase = 'idle' | 'active' | 'won' | 'lost'

export interface OfficeState {
  phase: OfficePhase
  roleId: BossId
  payload: RoastPayload | null
  matchScore: number
  targetScore: number
  impatience: number
  maxImpatience: number
  turnsLeft: number
  maxTurns: number
  combo: number
  activeBulletIndex: number
  fixedBullets: Record<string, string>
  usedCardIds: string[]
  podCursor: number
  lastOutcome: TurnOutcome | null
  log: TurnOutcome[]
  ducks: Record<DuckAgentId, DuckAgentInfo>
}
