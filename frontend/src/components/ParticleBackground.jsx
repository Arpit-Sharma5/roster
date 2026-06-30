import { useEffect, useRef } from 'react'
import './ParticleBackground.css'

const PARTICLE_COUNT = 35

function ParticleBackground() {
  const containerRef = useRef(null)
  const animationRef = useRef(null)
  const particlesRef = useRef([])

  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reducedMotion) return

    // Create particles
    const particles = []
    for (let i = 0; i < PARTICLE_COUNT; i++) {
      const el = document.createElement('div')
      const type = Math.random() > 0.7 ? 'spark' : Math.random() > 0.4 ? 'ember' : 'smoke'
      el.className = `particle particle--${type}`
      const size = type === 'smoke' ? Math.random() * 40 + 20 : Math.random() * 6 + 2
      el.style.width = `${size}px`
      el.style.height = `${size}px`

      const particle = {
        el,
        x: Math.random() * window.innerWidth,
        y: window.innerHeight + Math.random() * 100,
        speedX: (Math.random() - 0.5) * 0.5,
        speedY: -(Math.random() * 1.2 + 0.3),
        opacity: Math.random() * 0.6 + 0.2,
        fadeRate: Math.random() * 0.002 + 0.001,
        wobble: Math.random() * Math.PI * 2,
        wobbleSpeed: Math.random() * 0.02 + 0.005,
        wobbleAmount: Math.random() * 30 + 10,
      }
      el.style.opacity = particle.opacity
      container.appendChild(el)
      particles.push(particle)
    }
    particlesRef.current = particles

    // Animate
    function animate() {
      particles.forEach((p) => {
        p.y += p.speedY
        p.wobble += p.wobbleSpeed
        p.x += p.speedX + Math.sin(p.wobble) * 0.3
        p.opacity -= p.fadeRate

        // Reset particle when it fades out or goes off screen
        if (p.opacity <= 0 || p.y < -50) {
          p.x = Math.random() * window.innerWidth
          p.y = window.innerHeight + 20
          p.opacity = Math.random() * 0.6 + 0.2
          p.wobble = Math.random() * Math.PI * 2
        }

        p.el.style.transform = `translate(${p.x}px, ${p.y}px)`
        p.el.style.opacity = p.opacity
      })
      animationRef.current = requestAnimationFrame(animate)
    }
    animate()

    return () => {
      cancelAnimationFrame(animationRef.current)
      particles.forEach((p) => p.el.remove())
    }
  }, [])

  return <div ref={containerRef} className="particles-container" />
}

export default ParticleBackground
