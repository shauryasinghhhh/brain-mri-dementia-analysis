function ResultsPanel({ originalImage, heatmapImage, results, isProcessing }) {
  const severityMeta = {
    Normal:   { color: '#22c55e', bg: '#052e16', border: '#166534', desc: 'No significant dementia pattern detected in this scan.' },
    Mild:     { color: '#22c55e', bg: '#052e16', border: '#166534', desc: 'Early cognitive changes detected - lifestyle and medical monitoring recommended.' },
    Moderate: { color: '#f59e0b', bg: '#1c1000', border: '#92400e', desc: 'Noticeable cognitive impact - medical monitoring required.' },
    Severe:   { color: '#ef4444', bg: '#1f0000', border: '#991b1b', desc: 'Advanced condition - immediate medical attention needed.' },
  }

  const current = results ? severityMeta[results.severity] || severityMeta.Normal : null
  const severityLevels = ['Normal', 'Mild', 'Moderate', 'Severe']

  const sourceLabel = {
    trained_centroids: 'Trained feature-bank classifier',
    saved_model: 'Saved CNN model',
    demo_fallback: 'Demo fallback',
  }[results?.modelSource] || null

  return (
    <section className="results-section">
      <div className="section-header">
        <h2>Detection Results</h2>
        {results && <span className="result-timestamp">Analysis complete</span>}
      </div>

      <div className="image-comparison">
        <div className="image-card">
          <div className="image-label">Original MRI</div>
          {originalImage
            ? <img src={originalImage} alt="Original MRI scan" />
            : <div className="image-placeholder">-</div>}
        </div>

        <div className="image-card">
          <div className="image-label gradcam-label">
            Grad-CAM Heatmap
            <span className="label-badge">Explainable AI</span>
          </div>
          {/* While processing: show original grayscale so the panel is not empty */}
          {isProcessing && originalImage && (
            <div style={{ position: 'relative', display: 'inline-block' }}>
              <img src={originalImage} alt="Awaiting Grad-CAM" style={{ filter: 'grayscale(100%)', opacity: 0.6 }} />
              <div style={{
                position: 'absolute', inset: 0, display: 'flex',
                alignItems: 'center', justifyContent: 'center',
                background: 'rgba(0,0,0,0.35)', borderRadius: '6px',
              }}>
                <span className="pulse-text" style={{ color: '#fff', fontSize: '0.85rem' }}>Generating heatmap...</span>
              </div>
            </div>
          )}
          {/* After analysis: show heatmap if detected, else show original grayscale */}
          {!isProcessing && heatmapImage && results?.detected && (
            <img src={heatmapImage} alt="Grad-CAM activation heatmap" />
          )}
          {!isProcessing && !heatmapImage && originalImage && (
            <img src={originalImage} alt="Original MRI — no significant regions detected" style={{ filter: 'grayscale(100%)' }} />
          )}
          {!isProcessing && !originalImage && (
            <div className="image-placeholder">Awaiting analysis</div>
          )}
        </div>
      </div>

      {isProcessing && !results && (
        <div className="processing-state">
          <div className="processing-track"><div className="processing-fill" /></div>
          <p>Running CNN model and Grad-CAM analysis...</p>
        </div>
      )}

      {results?.severity === 'Severe' && (
        <div className="severe-alert">
          <div className="severe-alert-icon">!</div>
          <div className="severe-alert-body">
            <strong>CRITICAL: Severe Dementia Detected</strong>
            <p>Immediate medical attention is required. Please contact a neurologist or emergency services as soon as possible. Do not delay seeking care.</p>
          </div>
        </div>
      )}

      {results && (
        <div className="results-grid">
          <div className={`detection-badge ${results.detected ? 'detected' : 'clear'}`}>
            <div className="badge-icon">{results.detected ? '!' : 'OK'}</div>
            <div className="badge-text">
              <strong>{results.prediction}</strong>
              <span>AI model confidence: {results.confidence}%</span>
              {sourceLabel && <span>Source: {sourceLabel}</span>}
            </div>
            <div className="confidence-pill">{results.confidence}%</div>
          </div>

          <div className="detail-card">
            <h3>Prediction Confidence</h3>
            <div className="conf-bar-track">
              <div
                className="conf-bar-fill"
                style={{ width: `${results.confidence}%` }}
              />
            </div>
            <div className="conf-labels">
              <span>0%</span>
              <span className="conf-value">{results.confidence}% confidence</span>
              <span>100%</span>
            </div>
          </div>

          <div className="detail-card severity-card" style={{ '--sev-border': current.border, '--sev-bg': current.bg }}>
            <h3>Severity Classification</h3>
            <div className="severity-levels">
              {severityLevels.map((level) => (
                <div
                  key={level}
                  className={`sev-chip ${results.severity === level ? 'active' : ''}`}
                  style={results.severity === level
                    ? { background: severityMeta[level].bg, borderColor: severityMeta[level].color, color: severityMeta[level].color }
                    : {}}
                >
                  {results.severity === level && <span className="sev-dot" style={{ background: severityMeta[level].color }} />}
                  {level}
                </div>
              ))}
            </div>
            <p className="severity-desc" style={{ color: current.color }}>{current.desc}</p>
          </div>

          <div className="detail-card">
            <h3>Affected Brain Regions</h3>
            {results.detected && (results.affectedRegions || []).length > 0 ? (
              <div className="regions-list">
                {(results.affectedRegions || []).map((region) => (
                  <div key={region.name} className="region-row">
                    <span className="region-name">{region.name}</span>
                    <div className="region-track">
                      <div
                        className="region-fill"
                        style={{ width: `${region.activation}%`, '--act': region.activation }}
                      />
                    </div>
                    <span className="region-pct">{region.activation}%</span>
                  </div>
                ))}
              </div>
            ) : (
              <p style={{ color: '#64748b', fontSize: '0.9rem', margin: '0.5rem 0 0' }}>
                {results.detected
                  ? 'No significant activation regions identified.'
                  : 'No affected regions — scan appears normal.'}
              </p>
            )}
          </div>

          <div className="detail-card recommendations-card">
            <h3>Clinical Recommendations</h3>
            <ul className="rec-list">
              {(results.recommendations || []).map((rec, i) => (
                <li key={i}>
                  <span className="rec-num">{i + 1}</span>
                  {rec}
                </li>
              ))}
            </ul>
          </div>

          <div className="detail-card risk-card">
            <h3>Progression Risk</h3>
            <div className="risk-value">{results.progressionRisk}</div>
            <p>Upload follow-up MRI scans to track disease progression over time using LSTM analysis.</p>
          </div>
        </div>
      )}

      <p className="disclaimer">
        This analysis is for research and educational purposes only. It is not a substitute for professional medical diagnosis. Always consult a qualified neurologist.
      </p>
    </section>
  )
}

export default ResultsPanel
