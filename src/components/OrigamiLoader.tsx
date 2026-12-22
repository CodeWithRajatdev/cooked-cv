interface OrigamiLoaderProps {
  label?: string
}

export function OrigamiLoader({ label = 'Recruiter is reading your CV...' }: OrigamiLoaderProps) {
  return (
    <div className="origami-overlay" role="status" aria-live="polite">
      <div className="origami-stage">
        <div className="origami-tumble" aria-hidden="true" />
        <div className="shadow-pulse" aria-hidden="true" />
      </div>
      <p className="origami-label">{label}</p>
    </div>
  )
}
