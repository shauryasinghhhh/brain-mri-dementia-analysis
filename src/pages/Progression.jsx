import { useNavigate } from 'react-router-dom'
import Layout from '../components/Layout'
import { getProgressionMeta, getScans, SEV_COLOR, SEV_RANK } from '../utils/scanData'

export default function Progression() {
  const scans = getScans()
  const navigate = useNavigate()

  return (
    <Layout>
      <div className="progression-page">
        <div className="page-header">
          <h2>Disease Progression Tracking</h2>
          <p>LSTM-based longitudinal analysis comparing your MRI scans over time to track improvement, stability, or worsening.</p>
        </div>

        {scans.length === 0 ? (
          <div className="content-card">
            <div className="empty-state">
              <div className="empty-icon">Track</div>
              <h3>No scans recorded yet</h3>
              <p>Upload at least one MRI scan to begin progression tracking.</p>
              <button className="btn-primary" onClick={() => navigate('/detection')}>Upload MRI Scan</button>
            </div>
          </div>
        ) : (
          <>
            {scans.length >= 2 && (() => {
              const prog = getProgressionMeta(scans[scans.length - 2].severity, scans[scans.length - 1].severity)
              return (
                <div className="prog-banner" style={{ borderColor: prog.color + '66', background: prog.color + '11' }}>
                  <div className="prog-icon" style={{ color: prog.color, fontSize: 32 }}>{prog.icon}</div>
                  <div>
                    <strong style={{ color: prog.color }}>LSTM Analysis: {prog.label}</strong>
                    <p>Compared scan #{scans.length - 1} ({scans[scans.length - 2].severity}) to scan #{scans.length} ({scans[scans.length - 1].severity})</p>
                  </div>
                </div>
              )
            })()}

            <div className="content-card">
              <h3 className="card-title">Severity Trend</h3>
              <div className="trend-chart">
                {scans.map((scan, i) => (
                  <div className="trend-col" key={i}>
                    <div className="trend-bar-wrap">
                      <div
                        className="trend-bar"
                        style={{
                          height: `${((SEV_RANK[scan.severity] ?? 0) / 3) * 100}%`,
                          background: SEV_COLOR[scan.severity] || '#64748b',
                        }}
                      />
                    </div>
                    <div className="trend-label">#{i + 1}</div>
                    <div className="trend-sev" style={{ color: SEV_COLOR[scan.severity] || '#94a3b8' }}>{scan.severity?.[0]}</div>
                  </div>
                ))}
              </div>
              <div className="trend-legend">
                {Object.entries(SEV_COLOR).map(([key, value]) => (
                  <span key={key}><span className="legend-dot" style={{ background: value }} />{key}</span>
                ))}
              </div>
            </div>

            <div className="content-card">
              <h3 className="card-title">Scan Timeline</h3>
              <div className="timeline">
                {[...scans].reverse().map((scan, i) => {
                  const origIndex = scans.length - 1 - i
                  const prevScan = origIndex > 0 ? scans[origIndex - 1] : null
                  const prog = prevScan ? getProgressionMeta(prevScan.severity, scan.severity) : null

                  return (
                    <div className="timeline-item" key={origIndex}>
                      <div className="timeline-dot" style={{ background: SEV_COLOR[scan.severity] || '#64748b' }} />
                      <div className="timeline-content">
                        <div className="timeline-header">
                          <strong>MRI Analysis #{origIndex + 1}</strong>
                          <span className="timeline-date">{new Date(scan.date).toLocaleString()}</span>
                        </div>
                        <div className="timeline-details">
                          <span className="sev-badge" style={{ color: SEV_COLOR[scan.severity] || '#94a3b8', borderColor: (SEV_COLOR[scan.severity] || '#94a3b8') + '44', background: (SEV_COLOR[scan.severity] || '#94a3b8') + '11' }}>
                            {scan.severity}
                          </span>
                          <span className="conf-badge">{scan.confidence}% confidence</span>
                          {prog && (
                            <span className="prog-badge" style={{ color: prog.color }}>
                              {prog.icon} {prog.label} from previous
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>

            <div className="content-card">
              <h3 className="card-title">About LSTM Progression Analysis</h3>
              <div className="info-grid">
                {[
                  { icon: 'Seq', title: 'Sequential Learning', desc: 'LSTM processes your scan history as a time series, learning temporal patterns in brain changes.' },
                  { icon: 'Feat', title: 'Feature Comparison', desc: 'CNN feature vectors from each scan are fed into LSTM to detect directional trends in brain tissue changes.' },
                  { icon: 'Eval', title: 'Outcome Classification', desc: 'The model classifies each new scan as Improved, Stable, or Worsened relative to your personal baseline.' },
                  { icon: '3+', title: 'Minimum 3 Scans', desc: 'Upload at least 3 MRI scans for the most accurate LSTM progression detection.' },
                ].map(item => (
                  <div className="info-item" key={item.title}>
                    <span className="info-icon">{item.icon}</span>
                    <div>
                      <strong>{item.title}</strong>
                      <p>{item.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </>
        )}
      </div>
    </Layout>
  )
}
