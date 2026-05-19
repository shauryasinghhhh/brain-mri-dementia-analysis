import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import Layout from '../components/Layout'
import UploadPanel from '../components/UploadPanel'
import PreprocessingPipeline from '../components/PreprocessingPipeline'
import ResultsPanel from '../components/ResultsPanel'
import { analyzeMRIImage, generateHeatmap, uploadImage } from '../utils/mriAnalysis'
import { ANALYSIS_VERSION, getProgressionMeta, getScans, saveScan, SEV_COLOR, updateScan } from '../utils/scanData'
import { createThumbnail } from '../utils/imageUtils'

function SummaryCard({ title, scan, badge }) {
  if (!scan) return null

  return (
    <div className="scan-summary-card">
      <div className="scan-summary-head">
        <div>
          <div className="scan-summary-title">{title}</div>
          <div className="scan-summary-date">{new Date(scan.date).toLocaleString()}</div>
        </div>
        {badge && <span className="scan-summary-badge">{badge}</span>}
      </div>

      <div className="scan-summary-body">
        <div className="scan-summary-thumb">
          {(scan.thumbnail || scan.imageUrl) ? <img src={scan.thumbnail || scan.imageUrl} alt={title} /> : <span>MRI</span>}
        </div>

        <div className="scan-summary-metrics">
          <div className="scan-metric">
            <span>Prediction</span>
            <strong>{scan.prediction}</strong>
          </div>
          <div className="scan-metric">
            <span>Severity</span>
            <strong style={{ color: SEV_COLOR[scan.severity] || '#e2e8f0' }}>{scan.severity}</strong>
          </div>
          <div className="scan-metric">
            <span>Confidence</span>
            <strong>{scan.confidence}%</strong>
          </div>
          <div className="scan-metric">
            <span>Status</span>
            <strong>{scan.detected ? 'Disease Detected' : 'No Dementia Detected'}</strong>
          </div>
        </div>
      </div>
    </div>
  )
}

export default function ScanDetails() {
  const navigate = useNavigate()
  const { scanIndex } = useParams()
  const parsedIndex = Number.parseInt(scanIndex, 10)

  const [scans, setScans] = useState(() => getScans())
  const [uploadedImage, setUploadedImage] = useState(null)
  const [heatmapImage, setHeatmapImage] = useState(null)
  const [isProcessing, setIsProcessing] = useState(false)
  const [results, setResults] = useState(null)
  const [showPipeline, setShowPipeline] = useState(false)
  const [apiError, setApiError] = useState(null)
  const [isRefreshingSavedScans, setIsRefreshingSavedScans] = useState(false)

  const getFriendlyError = (error) => {
    const message = error?.message || 'Could not complete the MRI analysis.'
    if (message.toLowerCase().includes('storage')) {
      return message
    }
    if (message.toLowerCase().includes('quota')) {
      return 'Browser storage is full. Please clear old MRI records from Reports and try again.'
    }
    if (message.toLowerCase().includes('backend')) {
      return `${message}. Make sure the backend server is running on port 8000.`
    }
    return message
  }

  const selectedScan = scans[parsedIndex]
  const latestIndex = scans.length - 1
  const latestScan = latestIndex >= 0 ? scans[latestIndex] : null

  const comparisonScan = useMemo(() => {
    if (!selectedScan || !latestScan) return null
    return latestIndex !== parsedIndex ? latestScan : null
  }, [latestIndex, latestScan, parsedIndex, selectedScan])

  const progression = comparisonScan
    ? getProgressionMeta(selectedScan?.severity, comparisonScan?.severity)
    : null

  const refreshSavedScan = async (index) => {
    const scan = getScans()[index]
    const imageSrc = scan?.image || scan?.imageUrl
    if (!imageSrc) return

    const { results: refreshedResults, heatmap } = await analyzeMRIImage(imageSrc)
    updateScan(index, {
      ...refreshedResults,
      image: scan.image || undefined,
      imageUrl: scan.imageUrl || undefined,
      thumbnail: scan.thumbnail || undefined,
      heatmap: heatmap || scan.heatmap,
      date: scan.date,
    })
  }

  useEffect(() => {
    let isCancelled = false

    const refreshLegacyScans = async () => {
      const currentScans = getScans()
      const indexesToRefresh = [...new Set([parsedIndex, currentScans.length - 1])]
        .filter(index => index >= 0)
        .filter(index => {
          const scan = currentScans[index]
          return (scan?.image || scan?.imageUrl) && scan.analysisVersion !== ANALYSIS_VERSION
        })

      if (indexesToRefresh.length === 0) return

      setIsRefreshingSavedScans(true)
      try {
        for (const index of indexesToRefresh) {
          await refreshSavedScan(index)
        }
        if (!isCancelled) {
          setScans(getScans())
        }
      } catch (err) {
        console.error('Saved scan refresh failed:', err)
      } finally {
        if (!isCancelled) {
          setIsRefreshingSavedScans(false)
        }
      }
    }

    refreshLegacyScans()

    return () => {
      isCancelled = true
    }
  }, [parsedIndex])

  const handleAnalyzeRecent = async (imageDataUrl) => {
    setUploadedImage(imageDataUrl)
    setHeatmapImage(null)
    setResults(null)
    setShowPipeline(true)
    setIsProcessing(true)
    setApiError(null)

    const [frontendHeatmap] = await Promise.all([
      generateHeatmap(imageDataUrl),
      new Promise(resolve => setTimeout(resolve, 600)),
    ])
    setHeatmapImage(frontendHeatmap)

    try {
      const { results: finalResults, heatmap } = await analyzeMRIImage(imageDataUrl)
      const displayHeatmap = finalResults.detected ? frontendHeatmap : null

      if (displayHeatmap) {
        setHeatmapImage(displayHeatmap)
      }

      setResults(finalResults)
      try {
        try {
          const thumbnail = await createThumbnail(imageDataUrl, 400)
          saveScan({
            ...finalResults,
            thumbnail,
            heatmap: displayHeatmap || heatmap,
            ...(await (async () => {
              try {
                const uploaded = await uploadImage(imageDataUrl)
                return { imageUrl: uploaded.url }
              } catch {
                return { image: imageDataUrl }
              }
            })()),
          })
        } catch {
          saveScan({
            ...finalResults,
            image: imageDataUrl,
            heatmap: displayHeatmap || heatmap,
          })
        }
      } catch (saveErr) {
        console.error('Recent MRI saved with warning:', saveErr)
        setApiError(getFriendlyError(saveErr))
      }
      setScans(getScans())
    } catch (err) {
      console.error('Recent MRI analysis failed:', err)
      setApiError(getFriendlyError(err))
    } finally {
      setIsProcessing(false)
    }
  }

  if (!selectedScan) {
    return (
      <Layout>
        <div className="scan-details-page">
          <div className="page-header">
            <h2>Scan Details</h2>
            <p>The selected MRI analysis could not be found.</p>
          </div>

          <div className="content-card">
            <div className="empty-state">
              <div className="empty-icon">MRI</div>
              <h3>Scan not available</h3>
              <p>Please return to the dashboard and select a valid MRI analysis.</p>
              <button className="btn-primary" onClick={() => navigate('/dashboard')}>Back to Dashboard</button>
            </div>
          </div>
        </div>
      </Layout>
    )
  }

  return (
    <Layout>
      <div className="scan-details-page">
        <div className="page-header">
          <h2>Scan Details and Recent MRI Upload</h2>
          <p>Review the selected MRI analysis, upload a recent scan, and compare the previous analysis with the current result.</p>
        </div>

        <div className="scan-detail-actions">
          <button className="btn-ghost" onClick={() => navigate('/dashboard')}>Back to Dashboard</button>
          <button className="btn-primary" onClick={() => navigate('/detection')}>Open Full MRI Detection</button>
        </div>

        <div className="content-card">
          <div className="compare-head">
            <div>
              <div className="card-title">Selected MRI Analysis</div>
              <div className="card-sub">This is the scan you opened from the dashboard.</div>
            </div>
          </div>

          {isRefreshingSavedScans && (
            <div className="training-status-banner" style={{ marginBottom: 16 }}>
              Refreshing saved scans with the latest analysis logic...
            </div>
          )}

          <SummaryCard title={`MRI Analysis #${parsedIndex + 1}`} scan={selectedScan} badge="Previous Analysis" />
        </div>

        <div className="content-card">
          <div className="compare-head">
            <div>
              <div className="card-title">Upload Recent MRI Scan</div>
              <div className="card-sub">Upload a new MRI here. If the recent scan shows disease, it will be saved and compared against the selected analysis.</div>
            </div>
          </div>

          <UploadPanel onAnalyze={handleAnalyzeRecent} isProcessing={isProcessing} />

          {apiError && (
            <div className="training-error-banner" style={{ marginTop: 16, marginBottom: 0 }}>
              Analysis failed: {apiError}
            </div>
          )}
        </div>

        {comparisonScan ? (
          <div className="content-card">
            <div className="compare-head">
              <div>
                <div className="card-title">Previous vs Current Analysis</div>
                <div className="card-sub">The current comparison uses the most recent MRI scan saved for this patient.</div>
              </div>
              <div className="compare-status" style={{ color: progression.color, borderColor: progression.color + '44', background: progression.color + '11' }}>
                {progression.icon} {progression.label}
              </div>
            </div>

            <div className="compare-grid">
              <SummaryCard title={`Previous Scan #${parsedIndex + 1}`} scan={selectedScan} badge="Baseline" />
              <SummaryCard title={`Current Recent Scan #${latestIndex + 1}`} scan={comparisonScan} badge={comparisonScan.detected ? 'Detected in Recent Scan' : 'Recent Scan Clear'} />
            </div>

            <div className="comparison-insights">
              <div className="compare-insight-card">
                <span>Previous Analysis</span>
                <strong>{selectedScan.prediction}</strong>
                <p>{selectedScan.severity} at {selectedScan.confidence}% confidence</p>
              </div>
              <div className="compare-insight-card">
                <span>Current Analysis</span>
                <strong>{comparisonScan.prediction}</strong>
                <p>{comparisonScan.severity} at {comparisonScan.confidence}% confidence</p>
              </div>
              <div className="compare-insight-card">
                <span>Trend</span>
                <strong style={{ color: progression.color }}>{progression.label}</strong>
                <p>{selectedScan.severity} to {comparisonScan.severity}</p>
              </div>
            </div>
          </div>
        ) : (
          <div className="content-card">
            <div className="empty-state compact-empty">
              <div className="empty-icon">Scan</div>
              <h3>No recent comparison yet</h3>
              <p>Upload a recent MRI scan above to generate the current analysis and compare it with this previous scan.</p>
            </div>
          </div>
        )}

        {showPipeline && (
          <PreprocessingPipeline
            imageSrc={uploadedImage}
            probabilities={results?.probabilities}
            isProcessing={isProcessing}
          />
        )}

        {(uploadedImage || isProcessing) && (
          <ResultsPanel
            originalImage={uploadedImage}
            heatmapImage={heatmapImage}
            results={results}
            isProcessing={isProcessing}
          />
        )}
      </div>
    </Layout>
  )
}
