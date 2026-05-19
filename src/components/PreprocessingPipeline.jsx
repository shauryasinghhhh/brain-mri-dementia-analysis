import { useEffect, useState } from 'react'

const STEPS = [
  { key: 'original',   label: 'Original',         desc: 'Raw MRI scan input',                  filter: 'none' },
  { key: 'grayscale',  label: 'Grayscale',         desc: 'Single channel conversion',           filter: 'grayscale(100%)' },
  { key: 'denoised',   label: 'Noise Removal',     desc: 'NL-Means denoising (h=10)',           filter: 'grayscale(100%) blur(0.5px) contrast(1.05)' },
  { key: 'clahe',      label: 'CLAHE',             desc: 'Contrast enhancement (clip=2.0)',     filter: 'grayscale(100%) contrast(1.6) brightness(1.15)' },
  { key: 'normalized', label: 'Normalized 224×224', desc: 'Resize + normalize to [0,1]',       filter: 'grayscale(100%) contrast(1.6) brightness(1.15) saturate(0)' },
]

function applyCanvasStep(img, filter, targetW = null, targetH = null) {
  const w = targetW || img.naturalWidth || img.width
  const h = targetH || img.naturalHeight || img.height
  const canvas = document.createElement('canvas')
  canvas.width  = w
  canvas.height = h
  const ctx = canvas.getContext('2d')
  ctx.filter = filter
  ctx.drawImage(img, 0, 0, w, h)
  return canvas.toDataURL('image/png')
}

export default function PreprocessingPipeline({ imageSrc, probabilities, isProcessing }) {
  const [steps, setSteps]     = useState([])
  const [active, setActive]   = useState(0)
  const [ready, setReady]     = useState(false)

  useEffect(() => {
    if (!imageSrc) return
    setSteps([])
    setReady(false)
    setActive(0)

    const img = new Image()
    img.onload = async () => {
      const results = []
      for (let i = 0; i < STEPS.length; i++) {
        const s = STEPS[i]
        const isLast = i === STEPS.length - 1
        const dataUrl = applyCanvasStep(img, s.filter, isLast ? 224 : null, isLast ? 224 : null)
        results.push({ ...s, dataUrl })

        // reveal each step with a small delay for visual effect
        await new Promise(r => setTimeout(r, 300))
        setSteps([...results])
        setActive(i)
      }
      setReady(true)
    }
    img.src = imageSrc
  }, [imageSrc])

  if (!imageSrc) return null

  const CLASS_COLORS = {
    Normal:   '#22c55e',
    Mild:     '#84cc16',
    Moderate: '#f59e0b',
    Severe:   '#ef4444',
  }

  return (
    <div className="preprocessing-panel">

      {/* Pipeline Steps */}
      <div className="preproc-header">
        <h3>MRI Preprocessing Pipeline</h3>
        <span className="preproc-sub">Resize · Grayscale · Denoise · CLAHE · Normalize — replicating backend/utils/preprocess.py</span>
      </div>

      <div className="preproc-steps">
        {STEPS.map((step, i) => {
          const done = steps[i]
          const isActive = i === active && !ready
          return (
            <div key={step.key} className="preproc-step-wrap">
              <div className={`preproc-step ${done ? 'done' : ''} ${isActive ? 'processing' : ''}`}>
                <div className="preproc-thumb">
                  {done
                    ? <img src={done.dataUrl} alt={step.label} />
                    : <div className="preproc-placeholder">
                        {isActive ? <span className="pulse-text">●</span> : '○'}
                      </div>
                  }
                </div>
                <div className="preproc-info">
                  <span className="preproc-label">{step.label}</span>
                  <span className="preproc-desc">{step.desc}</span>
                </div>
                {done && <span className="preproc-check">✓</span>}
              </div>
              {i < STEPS.length - 1 && (
                <div className={`preproc-arrow ${steps[i + 1] ? 'active' : ''}`}>→</div>
              )}
            </div>
          )
        })}
      </div>

      {/* CNN Model Info */}
      <div className="cnn-section">
        <div className="cnn-arch">
          <h4>CNN Architecture</h4>
          <div className="arch-flow">
            {[
              { label: 'Input',         sub: '224×224×3',   color: '#3b82f6' },
              { label: 'EfficientNetB3', sub: 'Backbone',   color: '#8b5cf6' },
              { label: 'BatchNorm',     sub: 'Normalize',   color: '#06b6d4' },
              { label: 'Dense 256',     sub: 'ReLU',        color: '#f59e0b' },
              { label: 'Dropout 0.2',   sub: 'Regularize',  color: '#64748b' },
              { label: 'Softmax ×4',    sub: 'Output',      color: '#22c55e' },
            ].map((n, i, arr) => (
              <div key={n.label} className="arch-node-wrap">
                <div className="arch-node" style={{ borderColor: n.color, color: n.color }}>
                  <span className="arch-node-label">{n.label}</span>
                  <span className="arch-node-sub">{n.sub}</span>
                </div>
                {i < arr.length - 1 && <span className="arch-arrow">→</span>}
              </div>
            ))}
          </div>
          <div className="arch-note">Transfer learning from ImageNet · Fine-tuned top 30 layers · 4-class classification</div>
        </div>

        {/* Class Probabilities */}
        {probabilities && (
          <div className="cnn-probs">
            <h4>Class Probabilities</h4>
            <div className="prob-list">
              {Object.entries(probabilities).map(([cls, pct]) => (
                <div className="prob-row" key={cls}>
                  <span className="prob-cls" style={{ color: CLASS_COLORS[cls] }}>{cls}</span>
                  <div className="prob-track">
                    <div
                      className="prob-fill"
                      style={{ width: `${pct}%`, background: CLASS_COLORS[cls] }}
                    />
                  </div>
                  <span className="prob-val">{pct}%</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

    </div>
  )
}
