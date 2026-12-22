import { ROLE_BRIEFS } from './demoData'
import type {
  BossId,
  DuckAgentId,
  DuckAgentInfo,
  OfficeState,
  ProofCard,
  RoastPayload,
  TurnOutcome,
  WeakBullet,
} from './types'

const TARGET_SCORE = 100
const MAX_IMPATIENCE = 100
const MAX_TURNS = 5
const POD_IDS: Array<'match1' | 'match2' | 'match3'> = ['match1', 'match2', 'match3']

function createInitialDucks(phase: 'idle' | 'active', roleId: BossId, firstRoast: string | null): Record<DuckAgentId, DuckAgentInfo> {
  const role = ROLE_BRIEFS[roleId]
  const awake = phase === 'active'
  return {
    sync: {
      id: 'sync',
      name: 'Sync Duck',
      station: 'Inbox Desk',
      spriteUrl: '/assets/ducks/sync-duck.svg',
      state: awake ? 'HANDOFF' : 'IDLE',
      statusText: awake ? 'Loaded Notion & daily logs into the Inbox Tray.' : 'Waiting for Notion dump or Demo Grind...',
      bubble: awake ? '📦 Logs synced!' : 'Zzz...',
      lastScore: null,
      lastRoast: null,
    },
    grind: {
      id: 'grind',
      name: 'Grind Duck',
      station: 'Streak Desk',
      spriteUrl: '/assets/ducks/grind-duck.svg',
      state: awake ? 'WORKING' : 'IDLE',
      statusText: awake ? 'Tracking your build streak multiplier (1x).' : 'Coffee warming up. Drop logs to start streak.',
      bubble: awake ? '🔥 1x Streak' : '☕ Idle',
      lastScore: null,
      lastRoast: null,
    },
    match1: {
      id: 'match1',
      name: 'Pod 1 · Scout',
      station: 'Research Pod 1',
      spriteUrl: '/assets/ducks/match-duck.svg',
      state: awake ? 'WORKING' : 'IDLE',
      statusText: awake ? `Scanning receipts for ${role.label} fit.` : 'Pod 1 standing by.',
      bubble: awake ? '🔍 Ready' : null,
      lastScore: null,
      lastRoast: null,
    },
    match2: {
      id: 'match2',
      name: 'Pod 2 · Metric',
      station: 'Research Pod 2',
      spriteUrl: '/assets/ducks/match-duck.svg',
      state: awake ? 'WORKING' : 'IDLE',
      statusText: awake ? `Checking numbers & benchmarks for ${role.company}.` : 'Pod 2 standing by.',
      bubble: awake ? '📊 Ready' : null,
      lastScore: null,
      lastRoast: null,
    },
    match3: {
      id: 'match3',
      name: 'Pod 3 · Impact',
      station: 'Research Pod 3',
      spriteUrl: '/assets/ducks/match-duck.svg',
      state: awake ? 'WORKING' : 'IDLE',
      statusText: awake ? 'Verifying real shipped proof vs. fluff.' : 'Pod 3 standing by.',
      bubble: awake ? '⚡ Ready' : null,
      lastScore: null,
      lastRoast: null,
    },
    boss: {
      id: 'boss',
      name: role.bossName,
      station: 'Corner Desk',
      spriteUrl: '/assets/ducks/roast-boss-duck.svg',
      state: awake ? 'WALKING' : 'IDLE',
      statusText: awake ? `Patrolling pods for ${role.label}. Impatience rising.` : 'Staring at buzzword CVs.',
      bubble: awake ? '👀 Show proof!' : '☕ Waiting',
      lastScore: null,
      lastRoast: firstRoast,
    },
    forge: {
      id: 'forge',
      name: 'Forge Duck',
      station: 'Printer Corner',
      spriteUrl: '/assets/ducks/forge-duck.svg',
      state: 'IDLE',
      statusText: awake ? 'Printer warmed up. Waiting for 3 matched proofs.' : 'Pixel printer on standby.',
      bubble: awake ? '🖨️ Ready' : null,
      lastScore: null,
      lastRoast: null,
    },
  }
}

export function createIdleOffice(roleId: BossId): OfficeState {
  return {
    phase: 'idle',
    roleId,
    payload: null,
    matchScore: 0,
    targetScore: TARGET_SCORE,
    impatience: 0,
    maxImpatience: MAX_IMPATIENCE,
    turnsLeft: MAX_TURNS,
    maxTurns: MAX_TURNS,
    combo: 1,
    activeBulletIndex: 0,
    fixedBullets: {},
    usedCardIds: [],
    podCursor: 0,
    lastOutcome: null,
    log: [],
    ducks: createInitialDucks('idle', roleId, null),
  }
}

export function startOfficeShift(payload: RoastPayload): OfficeState {
  const firstRoast = payload.weakBullets[0]?.roast ?? ROLE_BRIEFS[payload.bossId].tagline
  return {
    phase: 'active',
    roleId: payload.bossId,
    payload,
    matchScore: 0,
    targetScore: TARGET_SCORE,
    impatience: 15,
    maxImpatience: MAX_IMPATIENCE,
    turnsLeft: MAX_TURNS,
    maxTurns: MAX_TURNS,
    combo: 1,
    activeBulletIndex: 0,
    fixedBullets: {},
    usedCardIds: [],
    podCursor: 0,
    lastOutcome: null,
    log: [],
    ducks: createInitialDucks('active', payload.bossId, firstRoast),
  }
}

export function getActiveBullet(state: OfficeState): WeakBullet | null {
  return state.payload?.weakBullets[state.activeBulletIndex] ?? null
}

function getStreakMultiplier(combo: number, streakDays: number): number {
  const comboBoost = 1 + (combo - 1) * 0.12
  const streakBoost = streakDays >= 10 ? 1.15 : streakDays >= 5 ? 1.08 : 1
  return Number((comboBoost * streakBoost).toFixed(2))
}

function findNextUnfixedIndex(bullets: WeakBullet[], fixed: Record<string, string>, current: number): number {
  for (let i = 1; i <= bullets.length; i++) {
    const idx = (current + i) % bullets.length
    if (!fixed[bullets[idx].id]) return idx
  }
  return current
}

export function routeProofCard(state: OfficeState, cardId: string): OfficeState {
  if (state.phase !== 'active' || !state.payload) return state
  if (state.usedCardIds.includes(cardId)) return state

  const card = state.payload.cards.find((c) => c.id === cardId)
  const bullet = getActiveBullet(state)
  if (!card || !bullet) return state

  const podId = POD_IDS[state.podCursor % POD_IDS.length]
  const outcome = resolveRoute(card, bullet, state.combo, podId)

  const nextMatchScore = Math.min(state.targetScore, state.matchScore + outcome.progressGain)
  const nextImpatience = Math.min(
    state.maxImpatience,
    Math.max(0, state.impatience + outcome.impatienceGain - (outcome.verdict === 'crit' ? 8 : 0)),
  )
  const nextTurns = Math.max(0, state.turnsLeft - 1)
  const nextFixed = { ...state.fixedBullets }
  if (outcome.rewrittenBullet) {
    nextFixed[bullet.id] = outcome.rewrittenBullet
  }

  const allFixed = state.payload.weakBullets.every((b) => Boolean(nextFixed[b.id]))
  const nextPhase =
    nextMatchScore >= state.targetScore || allFixed
      ? 'won'
      : nextImpatience >= state.maxImpatience || nextTurns <= 0
        ? 'lost'
        : 'active'

  const nextBulletIndex =
    nextPhase === 'active'
      ? findNextUnfixedIndex(state.payload.weakBullets, nextFixed, state.activeBulletIndex)
      : state.activeBulletIndex

  const nextDucks: Record<DuckAgentId, DuckAgentInfo> = { ...state.ducks }

  // Update Sync Duck
  nextDucks.sync = {
    ...nextDucks.sync,
    state: nextPhase === 'active' ? 'HANDOFF' : 'IDLE',
    statusText: `Routed "${card.title}" to ${nextDucks[podId].name}.`,
    bubble: '📨 Routed!',
  }

  // Update Grind Duck
  if (outcome.verdict === 'backfire') {
    nextDucks.grind = {
      ...nextDucks.grind,
      state: 'SLACKING',
      statusText: `Fluff detected ("${card.title}"). Streak reset to 1x.`,
      bubble: '🤡 Zzz...',
      lastScore: card.fitScore,
      lastRoast: outcome.line,
    }
  } else {
    nextDucks.grind = {
      ...nextDucks.grind,
      state: 'WORKING',
      statusText: `Streak combo climbing! Active multiplier: ${outcome.comboAfter}x.`,
      bubble: `🔥 ${outcome.comboAfter}x Combo!`,
      lastScore: card.fitScore,
      lastRoast: null,
    }
  }

  // Update active Match Squad pod
  nextDucks[podId] = {
    ...nextDucks[podId],
    state: outcome.verdict === 'crit' ? 'HANDOFF' : outcome.verdict === 'backfire' ? 'SLACKING' : 'WORKING',
    statusText:
      outcome.verdict === 'crit'
        ? `Matched "${card.title}" (+${outcome.progressGain}% fit). Sent to Forge Duck!`
        : outcome.verdict === 'hit'
          ? `Partial match on "${card.title}" (+${outcome.progressGain}%).`
          : `Rejected fluff "${card.title}" (${card.fitScore}% fit).`,
    bubble: outcome.verdict === 'crit' ? '✨ Match!' : outcome.verdict === 'backfire' ? '🚨 Fluff!' : '🔎 Partial',
    lastScore: card.fitScore,
    lastRoast: outcome.line,
  }

  // Update Roast Boss Duck
  nextDucks.boss = {
    ...nextDucks.boss,
    state: nextPhase === 'won' ? 'IDLE' : outcome.verdict === 'backfire' ? 'WORKING' : 'WALKING',
    statusText: outcome.line,
    bubble: nextPhase === 'won' ? '✅ Shortlist' : outcome.verdict === 'backfire' ? '📢 ROASTED!' : '👀 Checking...',
    lastScore: card.fitScore,
    lastRoast: outcome.line,
  }

  // Update Forge Duck
  const fixedCount = Object.keys(nextFixed).length
  nextDucks.forge = {
    ...nextDucks.forge,
    state: nextPhase === 'won' ? 'HANDOFF' : fixedCount > 0 ? 'WORKING' : 'IDLE',
    statusText:
      nextPhase === 'won'
        ? 'Tailored Markdown resume printed and ready to download!'
        : `Formatted ${fixedCount}/${state.payload.weakBullets.length} proof-backed bullets.`,
    bubble: nextPhase === 'won' ? '🖨️ Printed!' : fixedCount > 0 ? `📄 ${fixedCount}/3` : '🖨️ Ready',
    lastScore: nextMatchScore,
    lastRoast: null,
  }

  return {
    ...state,
    phase: nextPhase,
    matchScore: nextPhase === 'won' ? state.targetScore : nextMatchScore,
    impatience: nextImpatience,
    turnsLeft: nextTurns,
    combo: outcome.comboAfter,
    activeBulletIndex: nextBulletIndex,
    fixedBullets: nextFixed,
    usedCardIds: [...state.usedCardIds, cardId],
    podCursor: state.podCursor + 1,
    lastOutcome: outcome,
    log: [...state.log, outcome],
    ducks: nextDucks,
  }
}

function resolveRoute(
  card: ProofCard,
  bullet: WeakBullet,
  combo: number,
  podId: 'match1' | 'match2' | 'match3',
): TurnOutcome {
  const isDirectCounter = card.countersBulletId === bullet.id
  const isStrongMatch = isDirectCounter || card.fitScore >= 75

  if (isStrongMatch) {
    const mult = getStreakMultiplier(combo, card.streakDays)
    const base = isDirectCounter ? card.damageToBoss : Math.round(card.damageToBoss * 0.85)
    const progressGain = Math.max(20, Math.round(base * mult))
    return {
      verdict: 'crit',
      podId,
      cardTitle: card.title,
      bulletId: bullet.id,
      progressGain,
      impatienceGain: 6,
      comboAfter: combo + 1,
      line: card.counterRoast,
      memeTag: card.memeTag,
      rewrittenBullet: card.rewrittenBullet || card.title,
    }
  }

  if (card.fitScore >= 45) {
    return {
      verdict: 'hit',
      podId,
      cardTitle: card.title,
      bulletId: bullet.id,
      progressGain: Math.max(12, card.damageToBoss),
      impatienceGain: 14,
      comboAfter: combo,
      line: card.counterRoast,
      memeTag: card.memeTag,
      rewrittenBullet: null,
    }
  }

  return {
    verdict: 'backfire',
    podId,
    cardTitle: card.title,
    bulletId: bullet.id,
    progressGain: 0,
    impatienceGain: Math.max(28, card.backfireDamage || bullet.damage),
    comboAfter: 1,
    line: card.counterRoast,
    memeTag: card.memeTag,
    rewrittenBullet: null,
  }
}

export function compileTailoredResume(state: OfficeState): string {
  const role = ROLE_BRIEFS[state.roleId]
  const name = state.payload?.candidateName ?? 'Builder'
  const lines: string[] = [
    `# ${name} — Tailored for ${role.label} (${role.company})`,
    '',
    '## Verified Proof-of-Work Bullets',
  ]

  for (const bullet of state.payload?.weakBullets ?? []) {
    const fixed = state.fixedBullets[bullet.id]
    if (fixed) {
      lines.push(`- ${fixed}`)
    } else {
      lines.push(`- [NEEDS PROOF] ${bullet.original}`)
    }
  }

  lines.push('', '---', 'Printed by Forge Duck at ProDucktive HQ (producktive.in)')
  return lines.join('\n')
}
