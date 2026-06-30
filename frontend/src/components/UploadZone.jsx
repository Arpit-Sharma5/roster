import { useState, useRef } from 'react'
import './UploadZone.css'

const MAX_UPLOAD_BYTES = 10 * 1024 * 1024

function UploadZone({ onUpload, isProcessing }) {
  const [dragOver, setDragOver] = useState(false)
  const [selectedFile, setSelectedFile] = useState(null)
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState('')
  const fileInputRef = useRef(null)

  const selectFile = (file) => {
    if (!file) return
    if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
      setSelectedFile(null)
      setError('Choose a PDF file.')
      return
    }
    if (file.size > MAX_UPLOAD_BYTES) {
      setSelectedFile(null)
      setError('The PDF must be 10 MB or smaller.')
      return
    }
    setError('')
    setSelectedFile(file)
  }

  const handleDragOver = (e) => {
    e.preventDefault()
    e.stopPropagation()
    setDragOver(true)
  }

  const handleDragLeave = (e) => {
    e.preventDefault()
    e.stopPropagation()
    setDragOver(false)
  }

  const handleDrop = (e) => {
    e.preventDefault()
    e.stopPropagation()
    setDragOver(false)
    const file = e.dataTransfer.files[0]
    selectFile(file)
  }

  const handleFileSelect = (e) => {
    selectFile(e.target.files[0])
  }

  const handleRemoveFile = (e) => {
    e.stopPropagation()
    setSelectedFile(null)
    setError('')
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  const handleSubmit = async () => {
    if (!selectedFile || uploading || isProcessing) return
    setUploading(true)
    try {
      await onUpload(selectedFile)
    } finally {
      setUploading(false)
    }
  }

  const zoneClasses = [
    'upload-zone',
    dragOver ? 'drag-over' : '',
    selectedFile ? 'has-file' : '',
  ].filter(Boolean).join(' ')

  return (
    <div className="upload-zone-wrapper">
      <div
        className={zoneClasses}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onClick={() => !selectedFile && fileInputRef.current?.click()}
        onKeyDown={(event) => {
          if (!selectedFile && (event.key === 'Enter' || event.key === ' ')) {
            event.preventDefault()
            fileInputRef.current?.click()
          }
        }}
        role="button"
        tabIndex={isProcessing ? -1 : 0}
        aria-disabled={isProcessing}
        aria-describedby="upload-help upload-error"
      >
        <div className="upload-icon">
          <svg viewBox="0 0 24 24">
            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
            <polyline points="17 8 12 3 7 8" />
            <line x1="12" y1="3" x2="12" y2="15" />
          </svg>
        </div>
        <h3 className="upload-title">
          {selectedFile ? selectedFile.name : 'Drop your resume here'}
        </h3>
        <p className="upload-subtitle">
          {selectedFile ? 'Ready to submit' : 'or click to browse'}
        </p>
        {!selectedFile && <p className="upload-formats" id="upload-help">PDF format, up to 10 MB</p>}

        {selectedFile && (
          <div className="file-info">
            <span className="file-info-name">{(selectedFile.size / 1024).toFixed(0)} KB</span>
            <button
              type="button"
              className="file-info-remove"
              onClick={handleRemoveFile}
              aria-label="Remove selected file"
            >
              &times;
            </button>
          </div>
        )}

        <input
          ref={fileInputRef}
          type="file"
          accept=".pdf"
          onChange={handleFileSelect}
        />
      </div>
      <p className="upload-error" id="upload-error" role="alert">{error}</p>

      <button
        type="button"
        className={`upload-submit ${uploading ? 'uploading' : ''}`}
        disabled={!selectedFile || uploading || isProcessing}
        onClick={handleSubmit}
      >
        {uploading ? 'Sending...' : isProcessing ? 'Processing...' : 'Roast my resume'}
      </button>
    </div>
  )
}

export default UploadZone
