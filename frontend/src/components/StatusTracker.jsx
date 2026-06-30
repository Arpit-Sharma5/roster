import './StatusTracker.css'

const STEPS = [
  { key: 'queued',     label: 'Queued',              description: 'Waiting in line...' },
  { key: 'processing', label: 'Processing',          description: 'Converting your PDF...' },
  { key: 'converting', label: 'Image conversion',    description: 'Preparing pages for analysis...' },
  { key: 'extracting', label: 'Extracting data',     description: 'Reading resume content...' },
  { key: 'roasting',   label: 'Generating feedback', description: 'Writing your roast...' },
]

function getStepIndex(status) {
  if (!status) return -1
  const s = status.toLowerCase()
  if (s.includes('queued') || s.includes('saving')) return 0
  if (s.includes('processing')) return 1
  if (s.includes('converting')) return 2
  if (s.includes('extracting') || s.includes('structured')) return 3
  if (s.includes('generating') || s.includes('roast')) return 4
  if (s.includes('processed') || s.includes('failed')) return 5
  return 0
}

function StatusTracker({ status }) {
  const activeIndex = getStepIndex(status)

  return (
    <div className="status-tracker">
      {STEPS.map((step, i) => {
        let state = 'waiting'
        if (i < activeIndex) state = 'completed'
        else if (i === activeIndex) state = 'active'

        return (
          <div key={step.key} className={`status-step ${state}`}>
            <div className="step-icon-wrapper">
              {state === 'active' ? (
                <div className="step-spinner" />
              ) : state === 'completed' ? (
                <span className="step-check">✓</span>
              ) : (
                <span className="step-dot" />
              )}
            </div>
            <div className="step-content">
              <div className="step-label">{step.label}</div>
              {state === 'active' && (
                <div className="step-description">{step.description}</div>
              )}
            </div>
          </div>
        )
      })}
    </div>
  )
}

export default StatusTracker
