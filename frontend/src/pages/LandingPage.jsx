import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import ParticleBackground from '../components/ParticleBackground'
import AgreementModal from '../components/AgreementModal'
import './LandingPage.css'

const HERO_TEXT = "Your resume is safe with us. Your ego is not."

function LandingPage() {
  const navigate = useNavigate()
  const [showAgreement, setShowAgreement] = useState(false)
  const [heroText, setHeroText] = useState('')
  const [heroComplete, setHeroComplete] = useState(false)
  const [animState, setAnimState] = useState('typing')

  useEffect(() => {
    // Timeline aligns with typing text (finishes around ~2.5s)
    const t1 = setTimeout(() => setAnimState('cloud'), 2600)
    const t2 = setTimeout(() => setAnimState('lightning'), 3600)
    const t3 = setTimeout(() => setAnimState('fire'), 3750)
    const t4 = setTimeout(() => setAnimState('morph'), 4800)
    const t5 = setTimeout(() => setAnimState('done'), 6200) // Extra buffer ensures the 1.2s morph transition completes smoothly before unmount

    return () => { clearTimeout(t1); clearTimeout(t2); clearTimeout(t3); clearTimeout(t4); clearTimeout(t5); }
  }, [])

  useEffect(() => {
    let i = 0
    const interval = setInterval(() => {
      if (i < HERO_TEXT.length) {
        setHeroText(HERO_TEXT.slice(0, i + 1))
        i++
      } else {
        clearInterval(interval)
        setHeroComplete(true)
      }
    }, 45)
    return () => clearInterval(interval)
  }, [])

  const handleCTAClick = () => {
    setShowAgreement(true)
  }

  const handleAcceptAgreement = () => {
    setShowAgreement(false)
    navigate('/roast')
  }

  return (
    <div className="landing-page">
      <ParticleBackground />

      <div className="landing-content">
        <div className="landing-logo">
          {animState !== 'done' && (
            <div className={`intro-cloud-anchor stage-${animState}`}>
              <svg className="intro-cloud-svg" viewBox="0 0 120 80" xmlns="http://www.w3.org/2000/svg">
                {/* Sleek, dark mode storm cloud with golden edge */}
                <path d="M40 30 A 20 20 0 0 1 80 30 A 15 15 0 0 1 100 45 A 15 15 0 0 1 85 60 L 35 60 A 15 15 0 0 1 20 45 A 15 15 0 0 1 40 30 Z" 
                      fill="rgba(20, 20, 25, 0.9)" 
                      stroke="var(--accent)" 
                      strokeWidth="1.5" />
              </svg>
              <div className="intro-lightning-bolt"></div>
            </div>
          )}
          <span className={`logo-text ${animState === 'morph' || animState === 'done' ? 'logo-visible' : 'logo-hidden'}`}>Roster</span>
        </div>

        <div className="landing-hero">
          <h1 className="hero-title" style={{ opacity: 1, animation: 'none' }}>
            {heroText}
            {!heroComplete && <span className="hero-cursor" />}
          </h1>
          {heroComplete && (
            <p className="hero-subtitle">
              Tired of polite recruiters ghosting you? Our AI will tell you exactly why it happened. No sugar-coating, no corporate jargon. Just brutal, ruthless honesty.
            </p>
          )}
        </div>

        <div className="landing-taunts">
          <p className="taunt-line">We see right through your <em>&quot;detail-oriented&quot;</em> typos.</p>
          <p className="taunt-line">We are not impressed that you <em>&quot;synergized cross-functional teams&quot;</em>.</p>
          <p className="taunt-line">Let&apos;s find out why you&apos;re <em>actually</em> unemployed.</p>
        </div>

        <div className="landing-cta">
          <button type="button" className={`cta-button ${animState === 'fire' || animState === 'fade' ? 'cta-on-fire' : ''}`} onClick={handleCTAClick}>
            Get Roasted
          </button>
          <p className="cta-subtext">No sign-up required. Your resume stays private.</p>
        </div>
      </div>

      {showAgreement && (
        <AgreementModal
          onAccept={handleAcceptAgreement}
          onClose={() => setShowAgreement(false)}
        />
      )}
    </div>
  )
}

export default LandingPage
