const API_BASE = 'http://localhost:8000'

export function generateHeatmap(imageSrc) {
  return new Promise((resolve) => {
    const canvas = document.createElement('canvas')
    const ctx = canvas.getContext('2d')
    const img = new Image()

    img.onload = () => {
      const w = img.width
      const h = img.height
      canvas.width = w
      canvas.height = h
      ctx.drawImage(img, 0, 0)

      const baseFrame = ctx.getImageData(0, 0, w, h)
      const pixels = baseFrame.data
      for (let i = 0; i < pixels.length; i += 4) {
        const gray = Math.round((pixels[i] * 0.299) + (pixels[i + 1] * 0.587) + (pixels[i + 2] * 0.114))
        const boosted = Math.max(0, Math.min(255, (gray - 14) * 1.08))
        pixels[i] = boosted
        pixels[i + 1] = boosted
        pixels[i + 2] = boosted
      }
      ctx.putImageData(baseFrame, 0, 0)

      const hotspots = [
        { cx: w * 0.40, cy: h * 0.33, r: w * 0.20, a: 0.58 },
        { cx: w * 0.27, cy: h * 0.61, r: w * 0.16, a: 0.50 },
        { cx: w * 0.63, cy: h * 0.51, r: w * 0.15, a: 0.46 },
      ]

      hotspots.forEach(({ cx, cy, r, a }) => {
        const gradient = ctx.createRadialGradient(cx, cy, 0, cx, cy, r)
        gradient.addColorStop(0.00, `rgba(220, 20, 20, ${a})`)
        gradient.addColorStop(0.28, `rgba(255, 90, 0, ${a * 0.82})`)
        gradient.addColorStop(0.58, `rgba(255, 205, 0, ${a * 0.48})`)
        gradient.addColorStop(1.00, 'rgba(255, 205, 0, 0)')
        ctx.fillStyle = gradient
        ctx.fillRect(0, 0, w, h)
      })

      resolve(canvas.toDataURL('image/png'))
    }

    img.src = imageSrc
  })
}

function dataURLtoBlob(dataUrl) {
  const [header, data] = dataUrl.split(',')
  const mime = header.match(/:(.*?);/)[1]
  const binary = atob(data)
  const arr = new Uint8Array(binary.length)

  for (let i = 0; i < binary.length; i++) {
    arr[i] = binary.charCodeAt(i)
  }

  return new Blob([arr], { type: mime })
}

function getTokenKey() {
  try {
    const user = JSON.parse(localStorage.getItem('vd_user'))
    return user?.id ? `vd_token_${user.id}` : 'vd_token_guest'
  } catch {
    return 'vd_token_guest'
  }
}

async function getToken() {
  const key = getTokenKey()
  const cached = localStorage.getItem(key)
  if (cached) return cached

  const form = new URLSearchParams()
  form.append('username', 'patient@demo.com')
  form.append('password', 'demo123')

  const res = await fetch(`${API_BASE}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: form,
  })

  if (!res.ok) {
    throw new Error('Login failed - cannot obtain token')
  }

  const data = await res.json()
  localStorage.setItem(key, data.access_token)
  return data.access_token
}

export async function analyzeMRIImage(imageDataUrl) {
  const token = await getToken()
  const blob = dataURLtoBlob(imageDataUrl)
  const formData = new FormData()
  formData.append('file', blob, 'scan.jpg')

  let response = await fetch(`${API_BASE}/mri/analyze`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
    body: formData,
  })

  if (!response.ok && response.status === 401) {
    localStorage.removeItem(getTokenKey())
    const newToken = await getToken()
    response = await fetch(`${API_BASE}/mri/analyze`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${newToken}` },
      body: formData,
    })
  }

  if (!response.ok) {
    throw new Error(`Backend error: ${response.status}`)
  }

  const apiData = await response.json()
  const heatmap = apiData.heatmap_b64
    ? (apiData.heatmap_b64.startsWith('data:') ? apiData.heatmap_b64 : `data:image/png;base64,${apiData.heatmap_b64}`)
    : null

  return {
    apiData,
    heatmap,
    results: {
      prediction: apiData.prediction,
      detected: apiData.detected,
      severity: apiData.severity,
      confidence: apiData.confidence,
      modelSource: apiData.modelSource,
      probabilities: apiData.probabilities,
      affectedRegions: apiData.affectedRegions,
      recommendations: apiData.recommendations,
      progressionRisk: apiData.progressionRisk,
    },
  }
}

export async function uploadImage(imageDataUrl) {
  const token = await getToken()
  const blob = dataURLtoBlob(imageDataUrl)
  const formData = new FormData()
  formData.append('file', blob, 'scan.jpg')

  let response = await fetch(`${API_BASE}/uploads/upload`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
    body: formData,
  })

  if (!response.ok && response.status === 401) {
    localStorage.removeItem(getTokenKey())
    const newToken = await getToken()
    response = await fetch(`${API_BASE}/uploads/upload`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${newToken}` },
      body: formData,
    })
  }

  if (!response.ok) {
    throw new Error(`Upload failed: ${response.status}`)
  }

  const data = await response.json()
  // return full URL
  return {
    filename: data.filename,
    url: `${API_BASE}${data.url}`,
  }
}
