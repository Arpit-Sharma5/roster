import { useState, useEffect, useRef } from 'react'
import StatusTracker from './StatusTracker'
import './RoastResult.css'

function RoastResult({ status, result, onReset, onCancel }) {
  const [displayedText, setDisplayedText] = useState('')
  const [isTyping, setIsTyping] = useState(false)
  const [showCopied, setShowCopied] = useState(false)
  const typingRef = useRef(null)
  const prevResultRef = useRef(null)

  // Typewriter effect when result arrives
  useEffect(() => {
    if (result && result !== prevResultRef.current) {
      prevResultRef.current = result
      setDisplayedText('')
      setIsTyping(true)
      let i = 0
      clearInterval(typingRef.current)
      typingRef.current = setInterval(() => {
        if (i < result.length) {
          setDisplayedText(result.slice(0, i + 1))
          i++
        } else {
          clearInterval(typingRef.current)
          setIsTyping(false)
        }
      }, 15)
    }
    return () => clearInterval(typingRef.current)
  }, [result])

  const handleCopy = async () => {
    if (result) {
      try {
        await navigator.clipboard.writeText(result)
        setShowCopied(true)
        setTimeout(() => setShowCopied(false), 2000)
      } catch {
        setShowCopied(false)
      }
    }
  }

  const handleRoastAgain = () => {
    setDisplayedText('')
    setIsTyping(false)
    prevResultRef.current = null
    clearInterval(typingRef.current)
    onReset()
  }

  // Idle state — no upload yet
  if (!status) {
    return (
      <div className="roast-result-card" aria-live="polite">
        <div className="result-placeholder">
          <h3 className="result-placeholder-title">Your brutal reality check will appear here...</h3>
          <div className="result-placeholder-skeleton">
            <div className="skeleton-line" />
            <div className="skeleton-line" />
            <div className="skeleton-line" />
            <div className="skeleton-line" />
          </div>
        </div>
      </div>
    )
  }

  // Failed state
  if (status === 'failed') {
    return (
      <div className="roast-result-card" aria-live="assertive">
        <div className="result-error">
          <p className="result-error-text">{result || "Something went wrong. Even the AI couldn't finish reading this garbage."}</p>
          <button type="button" className="result-btn result-btn--primary" onClick={handleRoastAgain}>
            Try Again
          </button>
        </div>
      </div>
    )
  }

  // Cancelled state
  if (status === 'cancelled') {
    return (
      <div className="roast-result-card" aria-live="polite">
        <div className="result-error">
          <p className="result-error-text">Roast cancelled. Escaped the brutality.</p>
          <button type="button" className="result-btn result-btn--primary" onClick={handleRoastAgain}>
            Roast Another Resume
          </button>
        </div>
      </div>
    )
  }

  // Processing state
  if (status !== 'processed') {
    return (
      <div className="roast-result-card" aria-live="polite">
        <div className="result-processing">
          <div className="result-processing-header">
            <span className="processing-title">Judging your life choices...</span>
          </div>
          <StatusTracker status={status} />
          <div style={{ marginTop: '32px', textAlign: 'center' }}>
            <button type="button" className="result-btn result-btn--secondary" onClick={onCancel}>
              Cancel Roast
            </button>
          </div>
        </div>
      </div>
    )
  }

  // Completed state with typewriter
  return (
    <div className="roast-result-card" aria-live="polite">
      <div className="result-success">
        <div className="result-header">
          <h3 className="result-title">The Damage is Done</h3>
        </div>
        <div className="roast-text">
          {displayedText}
          {isTyping && <span className="roast-cursor" />}
        </div>
        {!isTyping && displayedText && (
          <div className="result-actions">
            <button type="button" className="result-btn result-btn--secondary" onClick={handleRoastAgain}>
              Roast Again
            </button>
            <button type="button" className="result-btn result-btn--primary" onClick={handleCopy}>
              Copy Roast
            </button>
          </div>
        )}
      </div>
      {showCopied && <div className="copied-toast">Copied to clipboard</div>}
    </div>
  )
}

export default RoastResult
