import type { DuckAgentId, DuckAgentInfo, OfficeState } from '../game/types'

interface OfficeFloorProps {
  state: OfficeState
  selectedDuckId: DuckAgentId | null
  onSelectDuck: (id: DuckAgentId) => void
  lastPodId: 'match1' | 'match2' | 'match3' | null
  lastVerdict: 'crit' | 'hit' | 'backfire' | null
}

function DuckDesk({
  duck,
  selected,
  onSelect,
  tone,
  highlight,
}: {
  duck: DuckAgentInfo
  selected: boolean
  onSelect: () => void
  tone: 'peach' | 'cream' | 'mint' | 'rose' | 'sky'
  highlight?: 'spark' | 'fluff' | null
}) {
  const animClass =
    duck.state === 'WORKING'
      ? 'duck-working'
      : duck.state === 'WALKING'
        ? 'duck-walking'
        : duck.state === 'HANDOFF'
          ? 'duck-handoff'
          : duck.state === 'SLACKING'
            ? 'duck-slacking'
            : 'duck-idle'

  return (
    <button
      type="button"
      className={`desk-station tone-${tone} ${selected ? 'is-selected' : ''} ${highlight === 'spark' ? 'desk-spark' : ''} ${highlight === 'fluff' ? 'desk-fluff' : ''}`}
      onClick={onSelect}
      aria-pressed={selected}
    >
      <div className="desk-top">
        <span className="desk-label">{duck.station}</span>
        <span className={`state-pill state-${duck.state.toLowerCase()}`}>{duck.state}</span>
      </div>

      <div className="duck-stage">
        {duck.bubble && <span className="duck-bubble">{duck.bubble}</span>}
        <img src={duck.spriteUrl} alt={duck.name} className={`duck-sprite ${animClass}`} />
      </div>

      <div className="desk-name">{duck.name}</div>
    </button>
  )
}

export function OfficeFloor({
  state,
  selectedDuckId,
  onSelectDuck,
  lastPodId,
  lastVerdict,
}: OfficeFloorProps) {
  const { ducks } = state
  const matchPct = Math.round((state.matchScore / state.targetScore) * 100)
  const impatiencePct = Math.round((state.impatience / state.maxImpatience) * 100)

  return (
    <section className="office-room" aria-label="ProDucktive HQ Duck Office">
      <div className="room-meters">
        <div className="meter-block">
          <div className="meter-head">
            <span>MATCH SQUAD PROGRESS</span>
            <strong>{state.matchScore}% / 100%</strong>
          </div>
          <div className="meter-track" role="progressbar" aria-valuenow={state.matchScore} aria-valuemax={100}>
            <div className="meter-fill fill-mint" style={{ width: `${matchPct}%` }} />
          </div>
        </div>

        <div className="room-pills">
          <span className="room-pill">🔥 STREAK {state.combo}x</span>
          <span className="room-pill">⏳ TURNS {state.turnsLeft}/{state.maxTurns}</span>
          {state.payload?.source === 'live' && <span className="room-pill pill-live">LIVE AI</span>}
          {state.payload?.source === 'demo' && <span className="room-pill">DEMO GRIND</span>}
        </div>

        <div className="meter-block">
          <div className="meter-head">
            <span>BOSS IMPATIENCE</span>
            <strong className={impatiencePct >= 70 ? 'text-danger' : ''}>{state.impatience}%</strong>
          </div>
          <div className="meter-track" role="progressbar" aria-valuenow={state.impatience} aria-valuemax={100}>
            <div className="meter-fill fill-rose" style={{ width: `${impatiencePct}%` }} />
          </div>
        </div>
      </div>

      {/* Calm, well-spaced 3-column pastel office floorplan */}
      <div className="office-grid">
        <div className="office-col">
          <DuckDesk
            duck={ducks.sync}
            tone="peach"
            selected={selectedDuckId === 'sync'}
            onSelect={() => onSelectDuck('sync')}
          />
          <DuckDesk
            duck={ducks.grind}
            tone="cream"
            selected={selectedDuckId === 'grind'}
            onSelect={() => onSelectDuck('grind')}
            highlight={ducks.grind.state === 'SLACKING' ? 'fluff' : null}
          />
        </div>

        <div className="office-pods">
          <div className="pods-header">
            <span>MATCH SQUAD · 3 PARALLEL RESEARCH PODS</span>
            <span className="pods-hint">Click any duck to inspect</span>
          </div>
          <div className="pods-row">
            {(['match1', 'match2', 'match3'] as const).map((podId) => (
              <DuckDesk
                key={podId}
                duck={ducks[podId]}
                tone="mint"
                selected={selectedDuckId === podId}
                onSelect={() => onSelectDuck(podId)}
                highlight={
                  lastPodId === podId
                    ? lastVerdict === 'crit'
                      ? 'spark'
                      : lastVerdict === 'backfire'
                        ? 'fluff'
                        : null
                    : null
                }
              />
            ))}
          </div>
        </div>

        <div className="office-col">
          <DuckDesk
            duck={ducks.boss}
            tone="rose"
            selected={selectedDuckId === 'boss'}
            onSelect={() => onSelectDuck('boss')}
            highlight={lastVerdict === 'backfire' ? 'fluff' : null}
          />
          <DuckDesk
            duck={ducks.forge}
            tone="sky"
            selected={selectedDuckId === 'forge'}
            onSelect={() => onSelectDuck('forge')}
            highlight={state.phase === 'won' ? 'spark' : null}
          />
        </div>
      </div>
    </section>
  )
}
