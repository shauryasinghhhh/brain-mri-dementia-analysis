import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

const FEATURES = [
  { icon: '🔬', title: 'AI-Powered MRI Analysis', desc: 'CNN deep learning model detects vascular dementia from brain MRI scans with Grad-CAM explainability.' },
  { icon: '📊', title: 'Severity Classification', desc: 'Automatically classifies condition as Mild, Moderate, or Severe with confidence scoring.' },
  { icon: '🥗', title: 'Personalized Diet Plans', desc: 'AI-generated 7-day brain-health meal plans based on age, weight, diet preference, and allergies.' },
  { icon: '📈', title: 'Progression Tracking', desc: 'LSTM-based longitudinal analysis compares past and present MRI scans to detect improvement or worsening.' },
  { icon: '🔍', title: 'Explainable AI', desc: 'Grad-CAM heatmaps highlight exactly which brain regions triggered the detection.' },
  { icon: '📄', title: 'Clinical Reports', desc: 'Downloadable PDF reports with full MRI analysis, heatmaps, diet plan, and recommendations.' },
]

const STEPS = [
  { num: '01', title: 'Register & Login', desc: 'Create your secure patient account in minutes.' },
  { num: '02', title: 'Upload Brain MRI', desc: 'Upload your MRI scan — the system accepts standard image formats.' },
  { num: '03', title: 'AI Analysis', desc: 'The CNN model analyzes your scan and generates Grad-CAM heatmaps.' },
  { num: '04', title: 'Get Your Report', desc: 'View severity, recommendations, diet plan, and download your full PDF report.' },
]

export default function Landing() {
  const navigate = useNavigate()
  const { user } = useAuth()

  return (
    <div className="landing">
      {/* Navbar */}
      <nav className="land-nav">
        <div className="land-nav-inner">
          <div className="logo">
            <span className="logo-brain">🧠</span>
            <div className="logo-text">
              <span className="logo-name">VascuDetect AI</span>
              <span className="logo-sub">Vascular Dementia Prediction System</span>
            </div>
          </div>
          <div className="land-nav-actions">
            {user ? (
              <button className="btn-primary" onClick={() => navigate('/dashboard')}>Go to Dashboard</button>
            ) : (
              <>
                <button className="btn-ghost" onClick={() => navigate('/login')}>Login</button>
                <button className="btn-primary" onClick={() => navigate('/register')}>Get Started</button>
              </>
            )}
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="hero-section">
        <div className="hero-content">
          <div className="hero-badge">AI-Powered Medical Diagnostics</div>
          <h1 className="hero-title">
            Vascular Dementia Detection<br />
            <span className="hero-accent">Using Brain MRI & Explainable AI</span>
          </h1>
          <p className="hero-desc">
            Advanced deep learning platform that detects vascular dementia from brain MRI scans,
            provides Grad-CAM explainability, severity classification, personalized health guidance,
            and longitudinal progression tracking.
          </p>
          <div className="hero-actions">
            <button className="btn-primary btn-lg" onClick={() => navigate(user ? '/detection' : '/register')}>
              Start Free Analysis
            </button>
            <button className="btn-ghost btn-lg" onClick={() => navigate('/login')}>
              Sign In
            </button>
          </div>
          <div className="hero-stats">
            <div className="stat"><strong>CNN</strong><span>Deep Learning</span></div>
            <div className="stat-div" />
            <div className="stat"><strong>Grad-CAM</strong></div>
            <div className="stat-div" />
            <div className="stat"><strong>LSTM</strong><span>Progression</span></div>
            <div className="stat-div" />
            <div className="stat"><strong>PDF</strong><span>Reports</span></div>
          </div>
        </div>
        <div className="hero-visual">
          <div className="brain-card">
            <div className="brain-scan-mock">
              <div className="scan-circle"></div>
              <div className="scan-hotspot h1"></div>
              <div className="scan-hotspot h2"></div>
              <div className="scan-hotspot h3"></div>
            </div>
            <div className="brain-card-info">
              <div className="brain-tag detected">Dementia Detected</div>
              <div className="brain-severity">Severity: <strong>Moderate</strong></div>
              <div className="brain-conf">Confidence: <strong>87.4%</strong></div>
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="features-section">
        <div className="section-inner">
          <h2 className="section-title">Complete Diagnostic Platform</h2>
          <p className="section-sub">Everything needed for early detection, monitoring, and personalized care</p>
          <div className="features-grid">
            {FEATURES.map(f => (
              <div className="feature-card" key={f.title}>
                <div className="feature-icon">{f.icon}</div>
                <h3>{f.title}</h3>
                <p>{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="steps-section">
        <div className="section-inner">
          <h2 className="section-title">How It Works</h2>
          <p className="section-sub">From MRI scan to complete clinical report in minutes</p>
          <div className="steps-grid">
            {STEPS.map((s, i) => (
              <div className="step-card" key={s.num}>
                <div className="step-num">{s.num}</div>
                <h3>{s.title}</h3>
                <p>{s.desc}</p>
                {i < STEPS.length - 1 && <div className="step-arrow">→</div>}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="cta-section">
        <div className="cta-inner">
          <h2>Start Your Free MRI Analysis Today</h2>
          <p>Register with a secure patient account. Demo: patient@demo.com / demo123</p>
          <button className="btn-primary btn-lg" onClick={() => navigate('/register')}>
            Create Patient Account
          </button>
        </div>
      </section>

      <footer className="land-footer">
        <p>VascuDetect AI · Spherenex Innovation Labs · For research and educational purposes only · Not a substitute for professional medical diagnosis</p>
      </footer>
    </div>
  )
}
