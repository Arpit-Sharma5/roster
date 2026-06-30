import { useEffect, useState } from 'react'
import './AgreementModal.css'

const CLAUSES = [
  "The feedback is AI-generated and meant to be entertaining, not professional advice",
  "My resume data is stored temporarily for processing and automatically expires",
  "I understand the roast may be exaggerated for comedic effect",
  "I'm ready to receive unfiltered, honest feedback",
]

function AgreementModal({ onAccept, onClose }) {
  const [checked, setChecked] = useState(new Array(CLAUSES.length).fill(false))

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [onClose])

  const toggleClause = (index) => {
    setChecked((prev) => {
      const next = [...prev]
      next[index] = !next[index]
      return next
    })
  }

  const allChecked = checked.every(Boolean)

  return (
    <div className="agreement-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="agreement-card" role="dialog" aria-modal="true" aria-labelledby="agreement-title">
        <button className="agreement-close" onClick={onClose} aria-label="Close agreement">&times;</button>
        <div className="agreement-header">
          <h2 className="agreement-title" id="agreement-title">Before we begin</h2>
          <p className="agreement-subtitle">Please acknowledge the following to continue.</p>
        </div>

        <div className="agreement-clauses">
          {CLAUSES.map((clause, i) => (
            <div
              key={i}
              className={`agreement-clause ${checked[i] ? 'checked' : ''}`}
              onClick={() => toggleClause(i)}
              onKeyDown={(event) => {
                if (event.key === 'Enter' || event.key === ' ') {
                  event.preventDefault()
                  toggleClause(i)
                }
              }}
              role="checkbox"
              aria-checked={checked[i]}
              tabIndex={0}
            >
              <div className="clause-checkbox">
                <span className="clause-checkmark">✓</span>
              </div>
              <span className="clause-text">{clause}</span>
            </div>
          ))}
        </div>

        <button
          type="button"
          className="agreement-cta"
          disabled={!allChecked}
          onClick={onAccept}
        >
          {allChecked ? 'Continue' : 'Acknowledge all to continue'}
        </button>
      </div>
    </div>
  )
}

export default AgreementModal
