import Layout from '../components/Layout'

const MOCK_PATIENTS = [
  { id: 1, name: 'John Doe',      email: 'patient@demo.com', age: 68, scans: 3, severity: 'Moderate', lastScan: '2026-05-10' },
  { id: 2, name: 'Priya Sharma',  email: 'priya@example.com', age: 71, scans: 5, severity: 'Severe',   lastScan: '2026-05-09' },
  { id: 3, name: 'Robert Chen',   email: 'robert@example.com', age: 65, scans: 2, severity: 'Mild',     lastScan: '2026-05-08' },
  { id: 4, name: 'Mary Johnson',  email: 'mary@example.com',   age: 73, scans: 4, severity: 'Moderate', lastScan: '2026-05-07' },
  { id: 5, name: 'David Wilson',  email: 'david@example.com',  age: 69, scans: 1, severity: 'Mild',     lastScan: '2026-05-05' },
]

const SEV_COLOR = { Mild: '#22c55e', Moderate: '#f59e0b', Severe: '#ef4444' }

const MODEL_METRICS = [
  { label: 'Model Accuracy',   value: '94.2%',  icon: '🎯', color: '#22c55e' },
  { label: 'Sensitivity',      value: '91.8%',  icon: '🔬', color: '#3b82f6' },
  { label: 'Specificity',      value: '96.1%',  icon: '✅', color: '#8b5cf6' },
  { label: 'F1 Score',         value: '0.931',  icon: '📊', color: '#f59e0b' },
  { label: 'Total Patients',   value: MOCK_PATIENTS.length, icon: '👥', color: '#06b6d4' },
  { label: 'Total Scans',      value: MOCK_PATIENTS.reduce((s, p) => s + p.scans, 0), icon: '📁', color: '#ec4899' },
]

export default function Admin() {
  const sevCounts = { Mild: 0, Moderate: 0, Severe: 0 }
  MOCK_PATIENTS.forEach(p => sevCounts[p.severity]++)

  return (
    <Layout>
      <div className="admin-page">
        <div className="page-header">
          <h2>Admin Panel</h2>
          <p>System overview, patient management, and AI model performance metrics.</p>
        </div>

        {/* Model Metrics */}
        <div className="admin-section">
          <h3 className="section-label">System & Model Performance</h3>
          <div className="admin-metrics">
            {MODEL_METRICS.map(m => (
              <div className="metric-card" key={m.label}>
                <div className="metric-icon" style={{ background: m.color + '22', color: m.color }}>{m.icon}</div>
                <div>
                  <div className="metric-value" style={{ color: m.color }}>{m.value}</div>
                  <div className="metric-label">{m.label}</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Severity Distribution */}
        <div className="admin-section">
          <h3 className="section-label">Severity Distribution</h3>
          <div className="sev-distribution">
            {Object.entries(sevCounts).map(([sev, count]) => (
              <div className="sev-dist-item" key={sev}>
                <div className="sev-dist-label" style={{ color: SEV_COLOR[sev] }}>{sev}</div>
                <div className="sev-dist-bar-track">
                  <div
                    className="sev-dist-bar-fill"
                    style={{ width: `${(count / MOCK_PATIENTS.length) * 100}%`, background: SEV_COLOR[sev] }}
                  />
                </div>
                <div className="sev-dist-count">{count} patients</div>
              </div>
            ))}
          </div>
        </div>

        {/* Patient Table */}
        <div className="admin-section">
          <h3 className="section-label">Patient Management</h3>
          <div className="patient-table-wrap">
            <table className="patient-table">
              <thead>
                <tr>
                  <th>#</th>
                  <th>Patient Name</th>
                  <th>Email</th>
                  <th>Age</th>
                  <th>Scans</th>
                  <th>Severity</th>
                  <th>Last Scan</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {MOCK_PATIENTS.map((p, i) => (
                  <tr key={p.id}>
                    <td>{i + 1}</td>
                    <td><strong>{p.name}</strong></td>
                    <td>{p.email}</td>
                    <td>{p.age}</td>
                    <td>{p.scans}</td>
                    <td>
                      <span className="sev-badge" style={{ color: SEV_COLOR[p.severity], background: SEV_COLOR[p.severity] + '11', borderColor: SEV_COLOR[p.severity] + '44' }}>
                        {p.severity}
                      </span>
                    </td>
                    <td>{p.lastScan}</td>
                    <td><button className="btn-sm">View</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* System Info */}
        <div className="admin-section">
          <h3 className="section-label">System Architecture</h3>
          <div className="system-info-grid">
            {[
              { label: 'Frontend', value: 'React 19 + Vite', icon: '⚛' },
              { label: 'Backend', value: 'FastAPI + Python', icon: '🐍' },
              { label: 'AI Model', value: 'EfficientNet CNN', icon: '🔬' },
              { label: 'Explainability', value: 'Grad-CAM', icon: '🎨' },
              { label: 'Progression', value: 'LSTM Network', icon: '📈' },
              { label: 'Database', value: 'MongoDB', icon: '🗄' },
              { label: 'Auth', value: 'JWT + bcrypt', icon: '🔐' },
              { label: 'Reports', value: 'PDF Generation', icon: '📄' },
            ].map(s => (
              <div className="sys-info-item" key={s.label}>
                <span className="sys-icon">{s.icon}</span>
                <div>
                  <div className="sys-label">{s.label}</div>
                  <div className="sys-value">{s.value}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </Layout>
  )
}
