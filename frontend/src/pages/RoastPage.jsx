import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import ParticleBackground from '../components/ParticleBackground'
import UploadZone from '../components/UploadZone'
import RoastResult from '../components/RoastResult'
import { apiRequest, deleteFileKeepalive } from '../api'
import './RoastPage.css'

const TERMINAL_STATUSES = new Set(['processed', 'failed', 'cancelled'])
const POLL_INTERVAL_MS = 3000

function RoastPage() {
  const navigate = useNavigate()
  const [status, setStatus] = useState(null)
  const [result, setResult] = useState(null)
  const [fileId, setFileId] = useState(null)
  const [isProcessing, setIsProcessing] = useState(false)
  const pollingRef = useRef(null)
  const requestRef = useRef(null)
  const fileIdRef = useRef(null)
  const pollInFlightRef = useRef(false)

  const stopPolling = useCallback(() => {
    clearTimeout(pollingRef.current)
    pollingRef.current = null
    requestRef.current?.abort()
    requestRef.current = null
  }, [])

  const pollFile = useCallback(async (id) => {
    if (pollInFlightRef.current) return

    const controller = new AbortController()
    requestRef.current = controller
    pollInFlightRef.current = true
    try {
      const data = await apiRequest(`/${id}`, { signal: controller.signal })
      setStatus(data.status)
      setResult(data.result || null)

      if (TERMINAL_STATUSES.has(data.status)) {
        setIsProcessing(false)
        stopPolling()
      }
    } catch (error) {
      if (!controller.signal.aborted) {
        setStatus('failed')
        setResult(error.message)
        setIsProcessing(false)
        stopPolling()
      }
    } finally {
      pollInFlightRef.current = false
      if (requestRef.current === controller) requestRef.current = null
    }
  }, [stopPolling])

  const startPolling = useCallback((id) => {
    stopPolling()
    pollFile(id)
    pollingRef.current = setInterval(() => pollFile(id), POLL_INTERVAL_MS)
  }, [pollFile, stopPolling])

  useEffect(() => {
    fileIdRef.current = fileId
  }, [fileId])

  useEffect(() => {
    const cleanUpOnExit = () => {
      if (fileIdRef.current) deleteFileKeepalive(fileIdRef.current)
    }
    window.addEventListener('pagehide', cleanUpOnExit)
    return () => {
      window.removeEventListener('pagehide', cleanUpOnExit)
      stopPolling()
    }
  }, [stopPolling])

  const handleUpload = async (file) => {
    const formData = new FormData()
    formData.append('file', file)

    stopPolling()
    setStatus('saving')
    setResult(null)
    setIsProcessing(true)

    try {
      const data = await apiRequest('/upload', {
        method: 'POST',
        body: formData,
      })
      setFileId(data.file_id)
      setStatus(data.status)
      startPolling(data.file_id)
    } catch (error) {
      setStatus('failed')
      setResult(error.message)
      setIsProcessing(false)
    }
  }

  const handleReset = async () => {
    const id = fileIdRef.current
    stopPolling()
    fileIdRef.current = null
    setFileId(null)
    setStatus(null)
    setResult(null)
    setIsProcessing(false)

    if (id) {
      try {
        await apiRequest(`/${id}`, { method: 'DELETE' })
      } catch {
        // The TTL index is a final cleanup backstop if immediate deletion fails.
      }
    }
  }

  const handleCancel = async () => {
    if (!fileIdRef.current) return
    try {
      const data = await apiRequest(`/${fileIdRef.current}/cancel`, {
        method: 'POST',
      })
      setStatus(data.status)
      if (TERMINAL_STATUSES.has(data.status)) {
        setIsProcessing(false)
        stopPolling()
      }
    } catch (error) {
      setStatus('failed')
      setResult(error.message)
      setIsProcessing(false)
      stopPolling()
    }
  }

  return (
    <div className="roast-page">
      <ParticleBackground />

      <header className="roast-header">
        <button className="header-brand" onClick={() => navigate('/')} aria-label="Return home">
          <span className="header-title">ROSTER</span>
        </button>
      </header>

      <main className="roast-main">
        <section className="column" aria-labelledby="upload-heading">
          <p className="column-label">Step 1</p>
          <h2 className="column-title" id="upload-heading">The Sacrifice</h2>
          <p className="column-subtitle">Submit your resume. We promise to judge every word.</p>
          <div className="upload-card">
            <UploadZone onUpload={handleUpload} isProcessing={isProcessing} />
          </div>
        </section>

        <section className="column" aria-labelledby="result-heading">
          <p className="column-label">Step 2</p>
          <h2 className="column-title" id="result-heading">The Verdict</h2>
          <p className="column-subtitle">Brace yourself. It&apos;s not going to be pretty.</p>
          <RoastResult
            status={status}
            result={result}
            onReset={handleReset}
            onCancel={handleCancel}
          />
        </section>
      </main>
    </div>
  )
}

export default RoastPage
