import type { AgentId, OfficeWorld, Point, WorldAgent } from './types'

export const WORLD_W = 960
export const WORLD_H = 560
export const VAULT_POS: Point = { x: 480, y: 112 }

interface HangoutSpot {
  x: number
  y: number
  label: string
}

const HANGOUTS: HangoutSpot[] = [
  { x: 115, y: 118, label: 'Lounging on the sofa' },
  { x: 205, y: 98, label: 'Browsing the bookshelf' },
  { x: 755, y: 110, label: 'Pulling an espresso' },
  { x: 845, y: 122, label: 'Chatting in the kitchen' },
  { x: 415, y: 132, label: 'Checking the Shared Vault' },
  { x: 545, y: 132, label: 'Reviewing Vault notes' },
  { x: 480, y: 290, label: 'Strolling the hallway' },
  { x: 480, y: 405, label: 'Waving at Biscuit' },
]

export function formatNow(): string {
  const d = new Date()
  return d.toTimeString().slice(0, 8)
}

function makeAgent(
  id: AgentId,
  name: string,
  role: string,
  color: string,
  accent: string,
  accessory: WorldAgent['accessory'],
  desk: Point,
  startX: number,
  startY: number,
): WorldAgent {
  return {
    id,
    name,
    role,
    color,
    accent,
    accessory,
    desk,
    x: startX,
    y: startY,
    target: { x: startX, y: startY },
    status: 'idle',
    pillLabel: 'Idle',
    idleActivity: 'Hanging out in the office',
    currentTask: 'Observing the Shared Memory Vault. Waiting for a prompt.',
    lastResult: 'No completed tasks yet — send a chat or run Sample Flow.',
    carryingPacket: false,
    idleTimer: 1.5 + Math.random() * 3.5,
    bobPhase: Math.random() * Math.PI * 2,
    facing: 1,
    activities: [{ time: formatNow(), text: 'Connected to ProDucktive Shared Memory Vault.' }],
  }
}

export function createInitialWorld(): OfficeWorld {
  const agents: Record<AgentId, WorldAgent> = {
    agent1: makeAgent('agent1', 'Agent 1', 'Listener · Auto-Learn', '#fb923c', '#ffedd5', 'headphones', { x: 135, y: 268 }, 125, 122),
    architect: makeAgent('architect', 'Architect', 'Council · Systems', '#38bdf8', '#e0f2fe', 'glasses', { x: 285, y: 268 }, 285, 268),
    pragmatist: makeAgent('pragmatist', 'Pragmatist', 'Council · Builder', '#34d399', '#d1fae5', 'cap', { x: 210, y: 368 }, 755, 114),
    agent2: makeAgent('agent2', 'Agent 2', 'Recaller · Memory Q&A', '#a78bfa', '#ede9fe', 'visor', { x: 825, y: 268 }, 545, 134),
    critic: makeAgent('critic', 'Critic', 'Council · Edge Cases', '#f472b6', '#fce7f3', 'tie', { x: 675, y: 268 }, 675, 268),
    judge: makeAgent('judge', 'Judge', 'Council · Synthesizer', '#facc15', '#fef9c3', 'crown', { x: 750, y: 368 }, 415, 132),
  }

  return {
    agents,
    packets: [],
    dog: {
      name: 'Biscuit',
      x: 480,
      y: 492,
      home: { x: 480, y: 492 },
      target: { x: 480, y: 492 },
      state: 'idle',
      stateTimer: 2,
      bobPhase: 0,
      facing: 1,
      fetchesCount: 0,
      bubble: '🐾 Click lawn to play fetch!',
    },
    ball: {
      x: 480,
      y: 492,
      startX: 480,
      startY: 492,
      targetX: 480,
      targetY: 492,
      flight: 1,
      active: false,
      heldByDog: false,
    },
    vaultPulse: 0,
    paused: false,
    elapsed: 0,
  }
}

export function appendAgentLog(agent: WorldAgent, text: string): void {
  agent.activities = [{ time: formatNow(), text }, ...agent.activities].slice(0, 14)
}

export function spawnMemoryPacket(
  world: OfficeWorld,
  from: Point,
  to: Point,
  color: string,
  label: string,
): void {
  world.packets.push({
    id: `${Date.now()}-${Math.random()}`,
    from: { ...from },
    to: { ...to },
    progress: 0,
    color,
    label,
  })
  world.vaultPulse = 1
}

export function setAgentWorking(
  world: OfficeWorld,
  id: AgentId,
  task: string,
  pillLabel: string,
  destination?: Point,
): void {
  const agent = world.agents[id]
  agent.status = 'working'
  agent.pillLabel = pillLabel
  agent.currentTask = task
  agent.target = destination ? { ...destination } : { ...agent.desk }
  agent.carryingPacket = true
  appendAgentLog(agent, task)
}

export function setAgentCompleted(
  world: OfficeWorld,
  id: AgentId,
  result: string,
  pillLabel = 'Completed',
): void {
  const agent = world.agents[id]
  agent.status = 'completed'
  agent.pillLabel = pillLabel
  agent.lastResult = result
  agent.carryingPacket = false
  agent.idleTimer = 6.5
  appendAgentLog(agent, `Completed: ${result.slice(0, 90)}`)
}

export function throwFetchBall(world: OfficeWorld, targetX: number, targetY: number): void {
  const clampedX = Math.max(70, Math.min(WORLD_W - 70, targetX))
  const clampedY = Math.max(455, Math.min(WORLD_H - 26, targetY))
  world.ball = {
    x: world.dog.home.x,
    y: world.dog.home.y - 16,
    startX: world.dog.home.x,
    startY: world.dog.home.y - 16,
    targetX: clampedX,
    targetY: clampedY,
    flight: 0,
    active: true,
    heldByDog: false,
  }
  world.dog.state = 'chasing'
  world.dog.target = { x: clampedX, y: clampedY }
  world.dog.bubble = '🎾 Woof!'
}

function moveToward(entity: { x: number; y: number; facing: 1 | -1 }, target: Point, speed: number, dt: number): boolean {
  const dx = target.x - entity.x
  const dy = target.y - entity.y
  const dist = Math.hypot(dx, dy)
  if (dist < 2.5) {
    entity.x = target.x
    entity.y = target.y
    return true
  }
  if (Math.abs(dx) > 1) entity.facing = dx >= 0 ? 1 : -1
  const step = Math.min(dist, speed * dt)
  entity.x += (dx / dist) * step
  entity.y += (dy / dist) * step
  return false
}

export function stepWorld(world: OfficeWorld, dt: number): void {
  if (world.paused) return
  const clampedDt = Math.min(dt, 0.05)
  world.elapsed += clampedDt
  world.vaultPulse = Math.max(0, world.vaultPulse - clampedDt * 1.4)

  // Step all 6 agents
  for (const agent of Object.values(world.agents)) {
    agent.bobPhase += clampedDt * (agent.status === 'working' ? 8 : 5)

    if (agent.status === 'working') {
      moveToward(agent, agent.target, 145, clampedDt)
      continue
    }

    if (agent.status === 'completed') {
      agent.idleTimer -= clampedDt
      if (agent.idleTimer <= 0) {
        agent.status = 'idle'
        agent.pillLabel = 'Idle'
        agent.idleTimer = 2 + Math.random() * 3
      }
      continue
    }

    if (agent.status === 'wandering') {
      const arrived = moveToward(agent, agent.target, 74, clampedDt)
      if (arrived) {
        agent.status = 'idle'
        agent.pillLabel = 'Idle'
        agent.idleTimer = 3.5 + Math.random() * 4.5
      }
      continue
    }

    // Idle agent picks a new cozy office hangout spot when timer expires
    agent.idleTimer -= clampedDt
    if (agent.idleTimer <= 0) {
      const useDesk = Math.random() < 0.25
      if (useDesk) {
        agent.target = { ...agent.desk }
        agent.idleActivity = 'Tidying up their desk'
      } else {
        const spot = HANGOUTS[Math.floor(Math.random() * HANGOUTS.length)]
        agent.target = {
          x: spot.x + (Math.random() * 26 - 13),
          y: spot.y + (Math.random() * 14 - 7),
        }
        agent.idleActivity = spot.label
      }
      agent.status = 'wandering'
      agent.pillLabel = 'Strolling'
    }
  }

  // Step flying memory packets
  for (const p of world.packets) {
    p.progress += clampedDt * 0.9
  }
  world.packets = world.packets.filter((p) => p.progress < 1)

  // Step tennis ball arc
  if (world.ball.active && !world.ball.heldByDog && world.ball.flight < 1) {
    world.ball.flight = Math.min(1, world.ball.flight + clampedDt * 2.1)
    const t = world.ball.flight
    world.ball.x = world.ball.startX + (world.ball.targetX - world.ball.startX) * t
    world.ball.y = world.ball.startY + (world.ball.targetY - world.ball.startY) * t - Math.sin(t * Math.PI) * 58
  }

  // Step Biscuit the Office Dog
  const dog = world.dog
  dog.bobPhase += clampedDt * (dog.state === 'chasing' || dog.state === 'returning' ? 14 : 4.5)

  if (dog.state === 'chasing') {
    const arrived = moveToward(dog, dog.target, 185, clampedDt)
    if (arrived && world.ball.flight >= 0.85) {
      world.ball.heldByDog = true
      dog.state = 'returning'
      dog.target = { ...dog.home }
      dog.bubble = '🎾 Bringing it back!'
    }
  } else if (dog.state === 'returning') {
    const arrived = moveToward(dog, dog.target, 150, clampedDt)
    world.ball.x = dog.x + dog.facing * 12
    world.ball.y = dog.y - 4
    if (arrived) {
      world.ball.active = false
      world.ball.heldByDog = false
      dog.state = 'happy'
      dog.stateTimer = 2.6
      dog.fetchesCount += 1
      dog.bubble = `💛 Good boy! (${dog.fetchesCount})`
    }
  } else if (dog.state === 'happy') {
    dog.stateTimer -= clampedDt
    if (dog.stateTimer <= 0) {
      dog.state = 'idle'
      dog.bubble = null
      dog.stateTimer = 3
    }
  } else {
    dog.stateTimer -= clampedDt
    if (dog.stateTimer <= 0) {
      dog.target = {
        x: 150 + Math.random() * (WORLD_W - 300),
        y: 468 + Math.random() * 52,
      }
      dog.stateTimer = 4 + Math.random() * 4
    }
    moveToward(dog, dog.target, 42, clampedDt)
  }
}

export function hitTestAgent(world: OfficeWorld, x: number, y: number): AgentId | null {
  for (const agent of Object.values(world.agents)) {
    if (Math.hypot(agent.x - x, agent.y - y) <= 26) {
      return agent.id
    }
  }
  return null
}
