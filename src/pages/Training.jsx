import { useState, useRef, useCallback, useEffect } from 'react'
import Layout from '../components/Layout'

const API = 'http://localhost:8000'

const CLASS_COLORS = {
  Normal:   '#22c55e',
  Mild:     '#60a5fa',
  Moderate: '#f59e0b',
  Severe:   '#ef4444',
}

// ── Drag-drop upload zone ─────────────────────────────────────────

function UploadZone({ label, title, description, accent, images, onAdd, onRemove, disabled }) {
  const inputRef   = useRef(null)
  const [drag, setDrag] = useState(false)

  const handleFiles = (files) => {
    Array.from(files).forEach(f => {
      if (!f.type.startsWith('image/')) return
      const url = URL.createObjectURL(f)
      onAdd({ file: f, preview: url })
    })
  }

  const onDrop = useCallback(e => {
    e.preventDefault(); setDrag(false)
    handleFiles(e.dataTransfer.files)
  }, [])

  return (
    <div className={`tz-wrapper ${drag ? 'tz-drag' : ''}`} style={{ '--tz-accent': accent }}>
      <div className="tz-header">
        <span className="tz-dot" style={{ background: accent }} />
        <span className="tz-title">{title}</span>
        <span className="tz-count">{images.length} image{images.length !== 1 ? 's' : ''}</span>
      </div>
      <p className="tz-desc">{description}</p>

      {/* Drop area */}
      <div
        className={`tz-drop ${disabled ? 'tz-disabled' : ''}`}
        onClick={() => !disabled && inputRef.current?.click()}
        onDragOver={e => { e.preventDefault(); !disabled && setDrag(true) }}
        onDragLeave={() => setDrag(false)}
        onDrop={disabled ? undefined : onDrop}
      >
        <span className="tz-icon">🖼️</span>
        <p>Drag images here or <span style={{ color: accent }}>browse</span></p>
        <p className="tz-hint">JPG, PNG, BMP supported</p>
      </div>
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        multiple
        style={{ display: 'none' }}
        onChange={e => handleFiles(e.target.files)}
        disabled={disabled}
      />

      {/* Preview grid */}
      {images.length > 0 && (
        <div className="tz-grid">
          {images.map((img, i) => (
            <div className="tz-thumb" key={i}>
              <img src={img.preview} alt={`${label}-${i}`} />
              {!disabled && (
                <button className="tz-remove" onClick={() => onRemove(i)}>✕</button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

// ── Metric bar ────────────────────────────────────────────────────

function MetricBar({ label, value, color, max = 100 }) {
  const pct = Math.min(100, (value / max) * 100)
  return (
    <div className="metric-bar-wrap">
      <div className="metric-bar-label">
        <span>{label}</span>
        <span style={{ color }}>{typeof value === 'number' ? value.toFixed(typeof value === 'number' && value < 1 ? 4 : 1) : '—'}{label.includes('Acc') ? '%' : ''}</span>
      </div>
      <div className="metric-bar-track">
        <div className="metric-bar-fill" style={{ width: `${pct}%`, background: color }} />
      </div>
    </div>
  )
}

// ── Main page ─────────────────────────────────────────────────────

export default function Training() {
  const [vdImages,     setVdImages]     = useState([])
  const [normalImages, setNormalImages] = useState([])
  const [phase,        setPhase]        = useState('upload')  // upload | training | done | error
  const [status,       setStatus]       = useState(null)
  const [pollTimer,    setPollTimer]    = useState(null)
  const [uploading,    setUploading]    = useState(false)

  // Test-prediction state
  const [testFile,     setTestFile]     = useState(null)
  const [testPreview,  setTestPreview]  = useState(null)
  const [testResult,   setTestResult]   = useState(null)
  const [testLoading,  setTestLoading]  = useState(false)
  const testRef = useRef(null)

  // Stored images on disk
  const [storedImages, setStoredImages] = useState({ vd: [], normal: [] })

  const refreshStoredImages = () => {
    fetch(`${API}/training/stored-images`)
      .then(r => r.json())
      .then(data => setStoredImages(data))
      .catch(() => {})
  }

  // Load stored images on mount
  useEffect(() => { refreshStoredImages() }, [])

  // Stop polling on unmount
  useEffect(() => () => clearInterval(pollTimer), [pollTimer])

  // ── Upload all images to backend ──────────────────────────────

  const uploadBatch = async (images, label) => {
    for (const img of images) {
      const fd = new FormData()
      fd.append('file', img.file)
      fd.append('label', label)
      await fetch(`${API}/training/upload`, { method: 'POST', body: fd })
    }
  }

  // ── Start training ────────────────────────────────────────────

  const handleStartTraining = async () => {
    if (vdImages.length === 0 || normalImages.length === 0) return
    setUploading(true)

    try {
      // Clear any previous session data
      await fetch(`${API}/training/clear`, { method: 'DELETE' }).catch(() => {})

      // Upload labeled images
      await uploadBatch(vdImages, 'vd')
      await uploadBatch(normalImages, 'normal')

      // Start training
      const res = await fetch(`${API}/training/start`, { method: 'POST' })
      if (!res.ok) {
        const err = await res.json()
        throw new Error(err.detail || 'Failed to start training')
      }

      setPhase('training')
      setUploading(false)

      // Poll status every 1.5 s
      const timer = setInterval(async () => {
        try {
          const r = await fetch(`${API}/training/status`)
          const s = await r.json()
          setStatus(s)
          if (s.done)  { clearInterval(timer); setPhase('done'); refreshStoredImages() }
          if (s.error) { clearInterval(timer); setPhase('error') }
        } catch { /* network hiccup, keep polling */ }
      }, 1500)
      setPollTimer(timer)

    } catch (err) {
      setStatus({ error: err.message })
      setPhase('error')
      setUploading(false)
    }
  }

  // ── Reset ─────────────────────────────────────────────────────

  const handleReset = async () => {
    clearInterval(pollTimer)
    await fetch(`${API}/training/clear`, { method: 'DELETE' }).catch(() => {})
    setVdImages([])
    setNormalImages([])
    setPhase('upload')
    setStatus(null)
    setTestFile(null)
    setTestPreview(null)
    setTestResult(null)
    refreshStoredImages()
  }

  // ── Test prediction ───────────────────────────────────────────

  const handleTestFile = (f) => {
    if (!f) return
    setTestFile(f)
    setTestPreview(URL.createObjectURL(f))
    setTestResult(null)
  }

  const handleRunTest = async () => {
    if (!testFile) return
    setTestLoading(true)
    try {
      const fd = new FormData()
      fd.append('file', testFile)
      const res = await fetch(`${API}/training/test`, { method: 'POST', body: fd })
      const data = await res.json()
      setTestResult(data)
    } catch {
      setTestResult({ error: 'Prediction failed. Is the backend running?' })
    }
    setTestLoading(false)
  }

  // ── Progress helpers ──────────────────────────────────────────

  const progressPct = status
    ? Math.round((status.epoch / (status.total_epochs || 10)) * 100)
    : 0

  const canTrain = vdImages.length > 0 && normalImages.length > 0 && phase === 'upload'

  // ── Render ────────────────────────────────────────────────────

  return (
    <Layout>
      <div className="training-page">

        {/* Header */}
        <div className="page-header">
          <h2>Model Training</h2>
          <p>Upload labeled MRI images to fine-tune the AI model. After training, detection confidence and class percentages will reflect your data.</p>
        </div>

        {/* ── Phase: Upload ──────────────────────────────────────── */}
        {(phase === 'upload' || phase === 'error') && (
          <>
            <div className="training-zones">
              <UploadZone
                label="vd"
                title="Vascular Dementia"
                description="Upload MRI scans where vascular dementia has been diagnosed."
                accent="#ef4444"
                images={vdImages}
                onAdd={img => setVdImages(p => [...p, img])}
                onRemove={i => setVdImages(p => p.filter((_, j) => j !== i))}
                disabled={uploading}
              />
              <UploadZone
                label="normal"
                title="Normal / Healthy"
                description="Upload MRI scans from healthy patients with no dementia."
                accent="#22c55e"
                images={normalImages}
                onAdd={img => setNormalImages(p => [...p, img])}
                onRemove={i => setNormalImages(p => p.filter((_, j) => j !== i))}
                disabled={uploading}
              />
            </div>

            {/* Requirements hint */}
            <div className="training-requirements">
              <div className={`req-item ${vdImages.length > 0 ? 'req-ok' : ''}`}>
                <span>{vdImages.length > 0 ? '✓' : '○'}</span>
                At least 1 Vascular Dementia image
              </div>
              <div className={`req-item ${normalImages.length > 0 ? 'req-ok' : ''}`}>
                <span>{normalImages.length > 0 ? '✓' : '○'}</span>
                At least 1 Normal image
              </div>
              <div className="req-tip">More images → better accuracy. Aim for 5+ per class.</div>
            </div>

            {phase === 'error' && status?.error && (
              <div className="training-error-banner">
                Training failed: {status.error}
              </div>
            )}

            {/* ── Stored training data on disk ──────────────────── */}
            {/* {(storedImages.vd.length > 0 || storedImages.normal.length > 0) && (
              <div className="stored-data-card">
                <div className="stored-data-header">
                  <span className="stored-data-title">Stored Training Data</span>
                  <span className="stored-data-sub">
                    {storedImages.vd.length} VD &nbsp;·&nbsp; {storedImages.normal.length} Normal — saved in backend/data/
                  </span>
                </div>
                <div className="stored-data-cols">
                  {[
                    { cls: 'vd',     label: 'Vascular Dementia', accent: '#ef4444' },
                    { cls: 'normal', label: 'Normal / Healthy',  accent: '#22c55e' },
                  ].map(({ cls, label: colLabel, accent }) => (
                    <div key={cls} className="stored-col">
                      <div className="stored-col-header" style={{ color: accent }}>
                        <span className="stored-col-dot" style={{ background: accent }} />
                        {colLabel}
                        <span className="stored-col-count">{storedImages[cls].length}</span>
                      </div>
                      {storedImages[cls].length === 0 ? (
                        <p className="stored-empty">No images stored</p>
                      ) : (
                        <div className="stored-grid">
                          {storedImages[cls].map(fname => (
                            <div key={fname} className="stored-thumb">
                              <img
                                src={`${API}/training/image/${cls}/${fname}`}
                                alt={fname}
                                loading="lazy"
                              />
                              <span className="stored-fname">{fname.slice(0, 8)}…</span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )} */}

            <div className="training-actions">
              <button
                className="btn-primary btn-lg"
                disabled={!canTrain || uploading}
                onClick={handleStartTraining}
              >
                {uploading ? <><span className="btn-spinner" /> Uploading images…</> : '🚀 Start Training'}
              </button>
              <p className="training-hint">
                Deep features are extracted from each image using EfficientNetB3 and
                class centroids are computed — each different brain image will produce unique predictions.
              </p>
            </div>
          </>
        )}

        {/* ── Phase: Training in progress ────────────────────────── */}
        {phase === 'training' && status && (
          <div className="content-card">
            <div className="training-progress-header">
              <span className="training-pulse" />
              <span className="card-title">Training in progress…</span>
              <span className="training-epoch-badge">
                Image {status.epoch} / {status.total_epochs}
              </span>
            </div>

            {/* Overall progress bar */}
            <div className="training-overall-bar">
              <div className="training-overall-fill" style={{ width: `${progressPct}%` }} />
            </div>
            <p className="training-overall-label">{progressPct}% complete</p>

            {/* Live metrics */}
            {status.accuracy !== null && (
              <div className="training-metrics">
                <MetricBar label="Features Extracted" value={status.accuracy} color="#3b82f6" />
              </div>
            )}

            {/* Log console */}
            <div className="training-log">
              {[...status.logs].reverse().map((l, i) => (
                <div key={i} className="log-line">{l}</div>
              ))}
            </div>
          </div>
        )}

        {/* ── Phase: Done ────────────────────────────────────────── */}
        {phase === 'done' && status && (
          <>
            <div className="content-card training-done-card">
              <div className="training-done-header">
                <span className="training-done-icon">✅</span>
                <div>
                  <div className="card-title">Training Complete</div>
                  <div className="card-sub">
                    {vdImages.length} VD + {normalImages.length} Normal images · centroid classifier
                  </div>
                </div>
                <button className="btn-ghost btn-sm" onClick={handleReset}>Train Again</button>
              </div>

              {/* Final metrics */}
              <div className="training-metrics" style={{ marginTop: 16 }}>
                <MetricBar label="Features Extracted" value={status.accuracy} color="#3b82f6" />
                {status.val_accuracy !== null && (
                  <MetricBar
                    label="Class Separation Score"
                    value={status.val_accuracy}
                    color="#22c55e"
                    max={100}
                  />
                )}
              </div>

              {/* Epoch chart (simple bars) */}
              {status.history?.length > 0 && (
                <div className="epoch-chart">
                  <div className="section-label" style={{ marginBottom: 8 }}>Feature extraction progress per image</div>
                  <div className="epoch-bars">
                    {status.history.map(h => (
                      <div key={h.epoch} className="epoch-col">
                        <div
                          className="epoch-bar-fill"
                          style={{ height: `${h.accuracy}%` }}
                          title={`Epoch ${h.epoch}: ${h.accuracy}%`}
                        />
                        <span className="epoch-bar-label">{h.epoch}</span>
                      </div>
                    ))}
                  </div>
                  <div className="epoch-chart-footer">
                    <span>0%</span><span>Epoch</span><span>100%</span>
                  </div>
                </div>
              )}

              {/* Log */}
              <div className="training-log" style={{ maxHeight: 140 }}>
                {[...status.logs].reverse().map((l, i) => (
                  <div key={i} className="log-line">{l}</div>
                ))}
              </div>

              <div className="training-note">
                The trained feature bank has been saved. MRI Detection will now use the
                uploaded training images directly when comparing new scans.
              </div>
            </div>

            {/* ── Test Prediction Panel ─────────────────────────── */}
            <div className="content-card">
              <div className="card-title" style={{ marginBottom: 4 }}>Test the Trained Model</div>
              <div className="card-sub" style={{ marginBottom: 16 }}>
                Upload a new MRI image to see how the updated model classifies it.
              </div>

              <div className="test-panel">
                {/* Upload side */}
                <div className="test-upload-side">
                  <div
                    className="test-drop"
                    onClick={() => testRef.current?.click()}
                  >
                    {testPreview
                      ? <img src={testPreview} alt="test MRI" className="test-preview-img" />
                      : <>
                          <span style={{ fontSize: 32 }}>🧠</span>
                          <p>Click to upload test MRI</p>
                        </>
                    }
                  </div>
                  <input
                    ref={testRef}
                    type="file"
                    accept="image/*"
                    style={{ display: 'none' }}
                    onChange={e => handleTestFile(e.target.files[0])}
                  />
                  {testFile && (
                    <button
                      className="btn-primary btn-full"
                      style={{ marginTop: 10 }}
                      disabled={testLoading}
                      onClick={handleRunTest}
                    >
                      {testLoading ? <><span className="btn-spinner" /> Analysing…</> : '🔍 Run Detection'}
                    </button>
                  )}
                </div>

                {/* Results side */}
                <div className="test-result-side">
                  {testResult?.error && (
                    <div className="training-error-banner">{testResult.error}</div>
                  )}
                  {testResult && !testResult.error && (
                    <>
                      <div
                        className="test-verdict"
                        style={{ color: testResult.detected ? '#ef4444' : '#22c55e' }}
                      >
                        {testResult.detected ? '⚠ Vascular Dementia Detected' : '✓ No Dementia Detected'}
                      </div>
                      <div className="test-confidence">
                        Confidence: <strong>{testResult.confidence}%</strong>
                        &nbsp;·&nbsp; Severity: <strong>{testResult.severity}</strong>
                      </div>

                      {/* Class probability bars */}
                      <div className="section-label" style={{ marginTop: 16, marginBottom: 8 }}>
                        Class Probabilities
                      </div>
                      {Object.entries(testResult.probabilities || {}).map(([cls, pct]) => (
                        <div key={cls} className="prob-row">
                          <span className="prob-label" style={{ color: CLASS_COLORS[cls] }}>{cls}</span>
                          <div className="prob-track">
                            <div
                              className="prob-fill"
                              style={{ width: `${pct}%`, background: CLASS_COLORS[cls] + 'cc' }}
                            />
                          </div>
                          <span className="prob-value">{pct.toFixed(1)}%</span>
                        </div>
                      ))}
                    </>
                  )}
                  {!testResult && !testLoading && (
                    <div className="test-empty">
                      Upload a test image and click Run Detection to see the updated model's output.
                    </div>
                  )}
                  {testLoading && (
                    <div className="test-empty">
                      <span className="btn-spinner" style={{ width: 24, height: 24, borderWidth: 3 }} />
                    </div>
                  )}
                </div>
              </div>
            </div>
          </>
        )}

      </div>
    </Layout>
  )
}
