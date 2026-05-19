import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import Layout from '../components/Layout'
import { getScans, SEV_COLOR } from '../utils/scanData'

export default function Dashboard() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const scans = getScans()
  const latest = scans[scans.length - 1]

  const stats = [
    { label: 'Total MRI Scans', value: scans.length || 0, icon: 'MRI', color: '#3b82f6' },
    { label: 'Current Severity', value: latest?.severity || 'N/A', icon: 'Risk', color: latest ? (SEV_COLOR[latest.severity] || '#64748b') : '#64748b' },
    { label: 'Last Analysis', value: latest ? new Date(latest.date).toLocaleDateString() : 'None', icon: 'Date', color: '#8b5cf6' },
    { label: 'AI Confidence', value: latest ? `${latest.confidence}%` : 'N/A', icon: 'AI', color: '#06b6d4' },
  ]

  const quickActions = [
    { label: 'Upload New MRI', desc: 'Analyze a brain MRI scan for dementia detection', icon: 'MRI', path: '/detection', color: '#3b82f6' },
    { label: 'Diet Planning', desc: 'Get a personalized 7-day brain-health meal plan', icon: 'Diet', path: '/diet', color: '#22c55e' },
    { label: 'Track Progression', desc: 'View your disease progression timeline', icon: 'Track', path: '/progression', color: '#8b5cf6' },
    { label: 'Download Reports', desc: 'View and download your clinical reports', icon: 'Report', path: '/reports', color: '#f59e0b' },
  ]

  return (
    <Layout>
      <div className="dashboard">
        <div className="welcome-banner">
          <div>
            <h2>Welcome back, {user?.name?.split(' ')[0]}</h2>
            <p>Here is your health overview. Upload an MRI scan to get started with AI analysis.</p>
          </div>
          <button className="btn-primary" onClick={() => navigate('/detection')}>
            + New MRI Scan
          </button>
        </div>

        <div className="stats-grid">
          {stats.map(stat => (
            <div className="stat-card" key={stat.label}>
              <div className="stat-icon" style={{ background: stat.color + '22', color: stat.color }}>{stat.icon}</div>
              <div>
                <div className="stat-value" style={{ color: stat.color }}>{stat.value}</div>
                <div className="stat-label">{stat.label}</div>
              </div>
            </div>
          ))}
        </div>

        <div className="dash-section">
          <h3>Quick Actions</h3>
          <div className="actions-grid">
            {quickActions.map(action => (
              <button className="action-card" key={action.label} onClick={() => navigate(action.path)}>
                <div className="action-icon" style={{ background: action.color + '22', color: action.color }}>{action.icon}</div>
                <div>
                  <div className="action-title">{action.label}</div>
                  <div className="action-desc">{action.desc}</div>
                </div>
              </button>
            ))}
          </div>
        </div>

        <div className="dash-section">
          <h3>Recent MRI Analyses</h3>
          {scans.length === 0 ? (
            <div className="empty-state">
              <div className="empty-icon">MRI</div>
              <p>No MRI scans yet. <button className="link-btn" onClick={() => navigate('/detection')}>Upload your first scan</button></p>
            </div>
          ) : (
            <div className="scans-list">
              {[...scans].reverse().slice(0, 5).map((scan, i) => {
                const origIndex = scans.length - 1 - i

                return (
                  <div className="scan-row" key={origIndex}>
                    <div className="scan-thumb">
                      {scan.thumbnail || scan.imageUrl
                        ? <img src={scan.thumbnail || scan.imageUrl} alt="MRI thumbnail" />
                        : 'MRI'}
                    </div>
                    <div className="scan-info">
                      <strong>MRI Analysis #{origIndex + 1}</strong>
                      <span>{new Date(scan.date).toLocaleString()}</span>
                    </div>
                    <div className="scan-severity" style={{ color: SEV_COLOR[scan.severity] || '#94a3b8' }}>
                      {scan.severity}
                    </div>
                    <div className="scan-conf">{scan.confidence}%</div>
                    <button className="btn-sm" onClick={() => navigate(`/scans/${origIndex}`)}>View</button>
                  </div>
                )
              })}
            </div>
          )}
        </div>

        <div className="dash-section">
          <h3>Patient Profile</h3>
          <div className="profile-grid">
            {[
              ['Name', user?.name],
              ['Email', user?.email],
              ['Age', user?.age ? `${user.age} years` : 'Not set'],
              ['Weight', user?.weight ? `${user.weight} kg` : 'Not set'],
              ['Gender', user?.gender || 'Not set'],
              ['Total Scans', scans.length || 0],
            ].map(([key, value]) => (
              <div className="profile-item" key={key}>
                <span className="profile-key">{key}</span>
                <span className="profile-val">{value}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </Layout>
  )
}
