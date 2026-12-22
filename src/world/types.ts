export type AgentId = 'agent1' | 'agent2' | 'architect' | 'pragmatist' | 'critic' | 'judge'

export type AgentStatus = 'idle' | 'wandering' | 'working' | 'carrying' | 'completed'

export type BgmTrack = 'lofi' | 'rush' | 'funk'

export interface MemoryItem {
  id: string
  user_id: string
  fact: string
  category: string
  source_agent: string
  created_at: string
}

export interface ActivityEntry {
  time: string
  text: string
}

export interface Point {
  x: number
  y: number
}

export interface WorldAgent {
  id: AgentId
  name: string
  role: string
  color: string
  accent: string
  accessory: 'glasses' | 'headphones' | 'cap' | 'tie' | 'visor' | 'crown'
  desk: Point
  x: number
  y: number
  target: Point
  status: AgentStatus
  pillLabel: string
  idleActivity: string
  currentTask: string
  lastResult: string
  carryingPacket: boolean
  idleTimer: number
  bobPhase: number
  facing: 1 | -1
  activities: ActivityEntry[]
}

export interface MemoryPacket {
  id: string
  from: Point
  to: Point
  progress: number
  color: string
  label: string
}

export interface TennisBall {
  x: number
  y: number
  startX: number
  startY: number
  targetX: number
  targetY: number
  flight: number
  active: boolean
  heldByDog: boolean
}

export interface FetchDog {
  name: string
  x: number
  y: number
  home: Point
  target: Point
  state: 'idle' | 'chasing' | 'returning' | 'happy'
  stateTimer: number
  bobPhase: number
  facing: 1 | -1
  fetchesCount: number
  bubble: string | null
}

export interface OfficeWorld {
  agents: Record<AgentId, WorldAgent>
  packets: MemoryPacket[]
  dog: FetchDog
  ball: TennisBall
  vaultPulse: number
  paused: boolean
  elapsed: number
}
