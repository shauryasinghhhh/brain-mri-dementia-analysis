import { useState, useRef } from 'react'

function UploadPanel({ onAnalyze, isProcessing }) {
  const [preview, setPreview] = useState(null)
  const [isDragging, setIsDragging] = useState(false)
  const fileInputRef = useRef(null)

  const handleFile = (file) => {
    if (!file || !file.type.startsWith('image/')) return
    const reader = new FileReader()
    reader.onload = (e) => setPreview(e.target.result)
    reader.readAsDataURL(file)
  }

  const handleDrop = (e) => {
    e.preventDefault()
    setIsDragging(false)
    handleFile(e.dataTransfer.files[0])
  }

  const handleRemove = (e) => {
    e.stopPropagation()
    setPreview(null)
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  return (
    <section className="upload-section">
      <div className="section-header">
        <h2>Brain MRI Upload</h2>
        <p>Upload a brain MRI scan to detect vascular dementia and analyze affected regions</p>
      </div>

      <div
        className={`drop-zone ${isDragging ? 'dragging' : ''} ${preview ? 'has-preview' : ''}`}
        onDragOver={(e) => { e.preventDefault(); setIsDragging(true) }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
        onClick={() => !preview && fileInputRef.current?.click()}
      >
        {preview ? (
          <div className="preview-container">
            <img src={preview} alt="MRI Preview" className="preview-image" />
            <button className="remove-btn" onClick={handleRemove}>✕ Remove</button>
          </div>
        ) : (
          <div className="upload-prompt">
            <div className="upload-icon">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                <path d="M9 13h6m-3-3v6m-9 1V7a2 2 0 012-2h6l2 2h6a2 2 0 012 2v8a2 2 0 01-2 2H5a2 2 0 01-2-2z" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </div>
            <p className="upload-title">Drag & drop MRI scan here</p>
            <span className="upload-sub">or click to browse files</span>
            <span className="file-hint">Supports JPG, PNG, BMP — Brain MRI scans only</span>
          </div>
        )}
      </div>

      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        style={{ display: 'none' }}
        onChange={(e) => handleFile(e.target.files[0])}
      />

      {preview && (
        <button
          className="analyze-btn"
          onClick={() => onAnalyze(preview)}
          disabled={isProcessing}
        >
          {isProcessing ? (
            <><span className="btn-spinner" /> Analyzing MRI Scan...</>
          ) : (
            <>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="18" height="18">
                <circle cx="11" cy="11" r="8" /><path d="m21 21-4.35-4.35" strokeLinecap="round" />
              </svg>
              Run AI Detection
            </>
          )}
        </button>
      )}
    </section>
  )
}

export default UploadPanel
