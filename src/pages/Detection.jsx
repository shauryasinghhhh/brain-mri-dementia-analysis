import { useState } from 'react'
import Layout from '../components/Layout'
import UploadPanel from '../components/UploadPanel'
import ResultsPanel from '../components/ResultsPanel'
import PreprocessingPipeline from '../components/PreprocessingPipeline'
import { analyzeMRIImage, generateHeatmap, uploadImage } from '../utils/mriAnalysis'
import { saveScan } from '../utils/scanData'
import { createThumbnail } from '../utils/imageUtils'

export default function Detection() {
  const [uploadedImage, setUploadedImage] = useState(null)
  const [heatmapImage, setHeatmapImage] = useState(null)
  const [isProcessing, setIsProcessing] = useState(false)
  const [results, setResults] = useState(null)
  const [showPipeline, setShowPipeline] = useState(false)
  const [apiError, setApiError] = useState(null)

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

  const handleAnalyze = async (imageDataUrl) => {
    setUploadedImage(imageDataUrl)
    setHeatmapImage(null)
    setResults(null)
    setShowPipeline(true)
    setIsProcessing(true)
    setApiError(null)

    try {
      const { results: finalResults, heatmap } = await analyzeMRIImage(imageDataUrl)
      const displayHeatmap = finalResults.detected ? await generateHeatmap(imageDataUrl) : null

      if (displayHeatmap) {
        setHeatmapImage(displayHeatmap)
      }

      setResults(finalResults)
      try {
        try {
          const thumbnail = await createThumbnail(imageDataUrl, 400)
          // Upload the full image when available and keep local storage lightweight.
          saveScan({
            ...finalResults,
            thumbnail,
            heatmap: displayHeatmap || (finalResults.detected ? heatmap : null),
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
            heatmap: displayHeatmap || (finalResults.detected ? heatmap : null),
          })
        }
      } catch (saveErr) {
        console.error('MRI result saved with warning:', saveErr)
        setApiError(getFriendlyError(saveErr))
      }
    } catch (err) {
      console.error('MRI analysis failed:', err)
      setApiError(getFriendlyError(err))
    } finally {
      setIsProcessing(false)
    }
  }

  return (
    <Layout>
      <div className="detection-page">
        <div className="page-header">
          <h2>Dementia MRI Detection</h2>
          <p>Upload a brain MRI scan to run AI-powered dementia detection with preprocessing, feature-bank analysis, and Grad-CAM explainability.</p>
        </div>

        <UploadPanel onAnalyze={handleAnalyze} isProcessing={isProcessing} />

        {apiError && (
          <div style={{
            margin: '1rem 0',
            padding: '0.9rem 1.2rem',
            background: 'rgba(255,80,80,0.12)',
            border: '1px solid rgba(255,80,80,0.4)',
            borderRadius: '10px',
            color: '#ff6b6b',
            fontSize: '0.9rem',
            display: 'flex',
            alignItems: 'center',
            gap: '0.6rem',
          }}>
            <span>Warning</span>
            <span><strong>Analysis Error:</strong> {apiError}</span>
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
