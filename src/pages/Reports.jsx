import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import Layout from '../components/Layout'
import { getProgressionMeta, getScanPreview, getScans, SEV_COLOR } from '../utils/scanData'

function getDietPlan() {
  try { return JSON.parse(localStorage.getItem('vd_diet_plan') || 'null') } catch { return null }
}

function getProgressionLabel(prev, curr) {
  return getProgressionMeta(prev, curr).label
}

function buildProgressionSection(scans, currentIndex) {
  if (currentIndex === 0) return null
  const prev = scans[currentIndex - 1]
  const curr = scans[currentIndex]
  const label = getProgressionLabel(prev.severity, curr.severity)
  const explanations = {
    Improved:  'Severity decreased compared to previous scan. Lifestyle interventions appear effective.',
    Stable:    'Severity unchanged from previous scan. Continue current treatment and monitoring.',
    Worsened:  'Severity increased compared to previous scan. Immediate neurologist consultation strongly recommended.',
  }
  return { label, explanation: explanations[label], prevSeverity: prev.severity, currSeverity: curr.severity, scanCount: currentIndex + 1 }
}

function printReport(scan, index, user, allScans) {
  const scanPreview = getScanPreview(scan)
  const diet     = getDietPlan()
  const prog     = buildProgressionSection(allScans, index)
  const regions  = scan.affectedRegions || [
    { name: 'Frontal Lobe',    activation: 92 },
    { name: 'Temporal Lobe',   activation: 78 },
    { name: 'White Matter',    activation: 65 },
    { name: 'Parietal Region', activation: 44 },
  ]
  const recs = scan.recommendations || [
    'Immediate neurologist consultation recommended',
    'Daily blood pressure monitoring (target < 130/80 mmHg)',
    'Mediterranean diet — omega-3 and antioxidant-rich foods',
    '30 minutes of aerobic exercise daily',
    'Cognitive stimulation: reading, puzzles, social engagement',
    'Reduce cardiovascular risk factors (smoking, alcohol, high sodium)',
  ]

  const sevClass = (scan.severity || 'Normal').toLowerCase()

  const dietSection = diet ? `
    <h2>Weekly Diet Plan — Monday</h2>
    <p style="font-size:12px;color:#64748b;margin-bottom:12px;">
      ${diet.preference} diet · Age ${diet.age} · ${diet.weight} kg
      ${diet.allergies?.length ? ` · No: ${diet.allergies.join(', ')}` : ''}
    </p>
    <table style="width:100%;border-collapse:collapse;font-size:13px;">
      <thead>
        <tr style="background:#dbeafe;">
          <th style="padding:8px 12px;text-align:left;color:#1e40af;">Meal</th>
          <th style="padding:8px 12px;text-align:left;color:#1e40af;">Food</th>
          <th style="padding:8px 12px;text-align:left;color:#1e40af;">Calories</th>
          <th style="padding:8px 12px;text-align:left;color:#1e40af;">Brain Benefit</th>
        </tr>
      </thead>
      <tbody>
        ${['breakfast', 'lunch', 'dinner'].map((m, i) => {
          const meal = diet.plan?.[0]?.[m]
          if (!meal) return ''
          return `<tr style="background:${i % 2 === 0 ? '#fff' : '#f8fafc'}">
            <td style="padding:8px 12px;font-weight:600;text-transform:capitalize;">${m}</td>
            <td style="padding:8px 12px;">${meal.name}</td>
            <td style="padding:8px 12px;">${meal.calories} kcal</td>
            <td style="padding:8px 12px;font-size:11px;color:#64748b;">${meal.reason}</td>
          </tr>`
        }).join('')}
      </tbody>
    </table>
  ` : '<p style="color:#64748b;font-size:13px;">No diet plan generated yet. Visit the Diet Planning section to create one.</p>'

  const progressionSection = prog ? `
    <h2>Disease Progression Analysis</h2>
    <div style="padding:14px 18px;border-radius:8px;border-left:4px solid ${prog.label === 'Improved' ? '#22c55e' : prog.label === 'Worsened' ? '#ef4444' : '#3b82f6'};background:${prog.label === 'Improved' ? '#f0fdf4' : prog.label === 'Worsened' ? '#fef2f2' : '#eff6ff'};">
      <strong style="font-size:16px;color:${prog.label === 'Improved' ? '#166534' : prog.label === 'Worsened' ? '#991b1b' : '#1e40af'};">
        ${prog.label === 'Improved' ? '↓' : prog.label === 'Worsened' ? '↑' : '→'} ${prog.label}
      </strong>
      <p style="margin:6px 0 0;font-size:13px;color:#374151;">${prog.explanation}</p>
      <p style="margin:6px 0 0;font-size:12px;color:#64748b;">Previous: ${prog.prevSeverity} → Current: ${prog.currSeverity} (Scan #${prog.scanCount} of ${allScans.length})</p>
    </div>
  ` : '<p style="color:#64748b;font-size:13px;">This is your first MRI scan. Upload follow-up scans to enable progression tracking.</p>'

  const win = window.open('', '_blank')
  win.document.write(`
    <!DOCTYPE html>
    <html>
    <head>
      <title>VascuDetect AI — Clinical Report #${index + 1}</title>
      <style>
        * { box-sizing: border-box; }
        body { font-family: Arial, sans-serif; max-width: 850px; margin: 0 auto; padding: 40px; color: #111; font-size: 14px; line-height: 1.6; }
        h1 { color: #1e40af; border-bottom: 3px solid #1e40af; padding-bottom: 10px; margin-bottom: 6px; }
        h2 { color: #1e40af; margin-top: 28px; margin-bottom: 12px; font-size: 16px; border-left: 4px solid #3b82f6; padding-left: 10px; }
        .header-row { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 8px; }
        .header-sub { color: #64748b; font-size: 13px; }
        .info-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; background: #f1f5f9; padding: 16px; border-radius: 8px; }
        .info-item label { display: block; font-size: 11px; color: #64748b; text-transform: uppercase; letter-spacing: 0.4px; }
        .info-item span  { font-weight: 600; font-size: 14px; }
        .severity-badge { font-size: 18px; font-weight: 700; padding: 6px 16px; border-radius: 6px; display: inline-block; margin: 6px 0; }
        .normal   { background: #dcfce7; color: #166534; }
        .mild     { background: #dcfce7; color: #166534; }
        .moderate { background: #fef3c7; color: #92400e; }
        .severe   { background: #fee2e2; color: #991b1b; }
        .severe-warn { background: #fee2e2; border: 2px solid #ef4444; border-radius: 8px; padding: 14px 18px; margin: 16px 0; }
        .severe-warn strong { color: #991b1b; font-size: 15px; }
        .severe-warn p { color: #7f1d1d; margin: 4px 0 0; font-size: 13px; }
        .images { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin: 12px 0; }
        .images img { width: 100%; border-radius: 8px; border: 1px solid #e2e8f0; }
        .images p { text-align: center; font-size: 11px; color: #64748b; margin: 4px 0 0; }
        .regions { width: 100%; border-collapse: collapse; font-size: 13px; }
        .regions th { background: #dbeafe; color: #1e40af; padding: 8px 12px; text-align: left; }
        .regions td { padding: 8px 12px; border-bottom: 1px solid #e2e8f0; }
        .regions tr:nth-child(even) td { background: #f8fafc; }
        .bar-wrap { display: flex; align-items: center; gap: 8px; }
        .bar { height: 8px; border-radius: 4px; background: linear-gradient(90deg, #ef4444, #f97316); }
        .recs { padding-left: 20px; }
        .recs li { margin-bottom: 8px; font-size: 13px; }
        .disclaimer { margin-top: 32px; padding: 16px; background: #fef9c3; border: 1px solid #fde047; border-radius: 8px; font-size: 11px; color: #713f12; line-height: 1.6; }
        @media print { body { padding: 20px; } }
      </style>
    </head>
    <body>

      <div class="header-row">
        <div>
          <h1>🧠 VascuDetect AI — Clinical Report</h1>
          <p class="header-sub">Vascular Dementia Prediction &amp; Monitoring System · Spherenex Innovation Labs</p>
        </div>
        <div style="text-align:right;font-size:13px;">
          <strong>Report #${index + 1}</strong><br/>
          ${new Date(scan.date).toLocaleString()}
        </div>
      </div>

      <h2>Patient Information</h2>
      <div class="info-grid">
        <div class="info-item"><label>Patient Name</label><span>${user?.name || 'N/A'}</span></div>
        <div class="info-item"><label>Email</label><span>${user?.email || 'N/A'}</span></div>
        <div class="info-item"><label>Age</label><span>${user?.age ? user.age + ' years' : 'N/A'}</span></div>
        <div class="info-item"><label>Gender</label><span>${user?.gender || 'N/A'}</span></div>
      </div>

      <h2>AI Diagnosis</h2>
      <p><strong>Prediction:</strong> ${scan.prediction || 'Vascular Dementia Detected'}</p>
      <p><strong>Severity:</strong> <span class="severity-badge ${sevClass}">${scan.severity}</span></p>
      <p><strong>Confidence Score:</strong> ${scan.confidence}%</p>
      <p><strong>Progression Risk:</strong> ${scan.progressionRisk || 'Moderate–High'}</p>

      ${scan.severity === 'Severe' ? `
        <div class="severe-warn">
          <strong>🚨 CRITICAL ALERT — Immediate Medical Attention Required</strong>
          <p>Severe vascular dementia has been detected. Please seek immediate neurological evaluation. Do not delay medical care.</p>
        </div>
      ` : ''}

      <h2>MRI Scan Images</h2>
      <div class="images">
        ${scanPreview
          ? `<div><img src="${scanPreview}" alt="Original MRI"/><p>Saved MRI Preview</p></div>`
          : '<div><div style="height:220px;display:flex;align-items:center;justify-content:center;border:1px solid #e2e8f0;border-radius:8px;color:#64748b;background:#f8fafc;">No MRI preview saved</div><p>MRI Preview</p></div>'}
        ${scan.heatmap
          ? `<div><img src="${scan.heatmap}" alt="Grad-CAM"/><p>Grad-CAM Activation Heatmap (Explainable AI)</p></div>`
          : '<div><div style="height:220px;display:flex;align-items:center;justify-content:center;border:1px solid #e2e8f0;border-radius:8px;color:#64748b;background:#f8fafc;">No heatmap saved</div><p>Grad-CAM Heatmap</p></div>'}
      </div>

      <h2>Affected Brain Regions (Grad-CAM Analysis)</h2>
      <table class="regions">
        <thead><tr><th>Brain Region</th><th>Activation</th><th>Visual</th></tr></thead>
        <tbody>
          ${regions.map(r => `
            <tr>
              <td>${r.name}</td>
              <td><strong>${r.activation}%</strong></td>
              <td><div class="bar-wrap"><div class="bar" style="width:${r.activation * 1.2}px"></div></div></td>
            </tr>
          `).join('')}
        </tbody>
      </table>

      <h2>Clinical Recommendations</h2>
      <ol class="recs">
        ${recs.map(r => `<li>${r}</li>`).join('')}
      </ol>

      <h2>Disease Progression</h2>
      ${progressionSection}

      <h2>Diet Plan</h2>
      ${dietSection}

      <div class="disclaimer">
        <strong>Medical Disclaimer:</strong> This report is generated by an AI system for research and educational purposes only.
        It is not a substitute for professional medical diagnosis. Always consult a qualified neurologist or healthcare provider
        for all medical decisions. The AI prediction may contain errors and should not be the sole basis for any clinical decision.
        Patient data is stored locally on this device and is not transmitted externally.
      </div>
    </body>
    </html>
  `)
  win.document.close()
  win.print()
}

export default function Reports() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [scans, setScans] = useState(() => getScans())

  const handleClearData = () => {
    const confirmed = window.confirm('Delete all saved MRI reports and analysis records? This cannot be undone.')
    if (!confirmed) return

    localStorage.removeItem('vd_scans')
    setScans([])
  }

  return (
    <Layout>
      <div className="reports-page">
        <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '12px', flexWrap: 'wrap' }}>
          <div>
            <h2>Clinical Reports</h2>
            <p>View and download detailed clinical reports for all your MRI analyses, including Grad-CAM heatmaps, diet plan, and progression analysis.</p>
          </div>
          {scans.length > 0 && (
            <button className="btn-ghost" onClick={handleClearData}>
              Clear Data
            </button>
          )}
        </div>

        {scans.length === 0 ? (
          <div className="content-card">
            <div className="empty-state">
              <div className="empty-icon">📄</div>
              <h3>No reports generated yet</h3>
              <p>Reports are created automatically after each MRI analysis.</p>
              <button className="btn-primary" onClick={() => navigate('/detection')}>Upload First MRI</button>
            </div>
          </div>
        ) : (
          <div className="reports-list">
            {[...scans].reverse().map((scan, i) => {
              const origIndex = scans.length - 1 - i
              const prog = origIndex > 0
                ? getProgressionLabel(scans[origIndex - 1].severity, scan.severity)
                : null

              return (
                <div className="report-card" key={i}>
                  <div className="report-thumb">
                    {getScanPreview(scan)
                      ? <img src={getScanPreview(scan)} alt="MRI thumbnail" />
                      : <span>🧠</span>}
                  </div>

                  <div className="report-info">
                    <div className="report-title">MRI Analysis Report #{origIndex + 1}</div>
                    <div className="report-meta">
                      <span className="report-date">📅 {new Date(scan.date).toLocaleString()}</span>
                      <span className="sev-badge" style={{ color: SEV_COLOR[scan.severity] || '#94a3b8', borderColor: (SEV_COLOR[scan.severity] || '#94a3b8') + '44', background: (SEV_COLOR[scan.severity] || '#94a3b8') + '11' }}>
                        {scan.severity}
                      </span>
                      <span className="conf-badge">{scan.confidence}% confidence</span>
                      {prog && (
                        <span className="prog-badge" style={{ color: prog === 'Improved' ? '#22c55e' : prog === 'Worsened' ? '#ef4444' : '#60a5fa' }}>
                          {prog === 'Improved' ? '↓' : prog === 'Worsened' ? '↑' : '→'} {prog}
                        </span>
                      )}
                    </div>
                    <div className="report-tags">
                      <span>✅ Original MRI + Grad-CAM</span>
                      <span>✅ Severity &amp; Confidence</span>
                      <span>✅ Affected Regions</span>
                      <span>✅ Recommendations</span>
                      <span>✅ Progression Analysis</span>
                      <span>✅ Diet Plan</span>
                      <span>✅ Medical Disclaimer</span>
                    </div>
                  </div>

                  <div className="report-actions">
                    {scan.severity === 'Severe' && (
                      <div className="report-severe-badge">🚨 Critical</div>
                    )}
                    <button className="btn-primary" onClick={() => printReport(scan, origIndex, user, scans)}>
                      📄 Download / Print
                    </button>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </Layout>
  )
}
