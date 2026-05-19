export const SEV_RANK = {
  Normal: 0,
  Mild: 1,
  Moderate: 2,
  Severe: 3,
}

export const ANALYSIS_VERSION = 'severity-v2'
const MAX_THUMBNAIL_LENGTH = 180_000

function getUserStorageKey() {
  try {
    const user = JSON.parse(localStorage.getItem('vd_user'))
    return user?.id ? `vd_scans_${user.id}` : 'vd_scans_guest'
  } catch {
    return 'vd_scans_guest'
  }
}

export const SEV_COLOR = {
  Normal: '#22c55e',
  Mild: '#60a5fa',
  Moderate: '#f59e0b',
  Severe: '#ef4444',
}

function isQuotaError(error) {
  return error?.name === 'QuotaExceededError'
    || error?.name === 'NS_ERROR_DOM_QUOTA_REACHED'
    || String(error?.message || '').toLowerCase().includes('quota')
}

function sanitizeScanForStorage(scan = {}) {
  const storeEntry = {
    ...scan,
    analysisVersion: scan.analysisVersion || ANALYSIS_VERSION,
  }

  storeEntry.hasImage = Boolean(storeEntry.image || storeEntry.imageUrl || storeEntry.thumbnail)
  storeEntry.hasHeatmap = Boolean(storeEntry.heatmap)

  if (typeof storeEntry.thumbnail === 'string' && storeEntry.thumbnail.length > MAX_THUMBNAIL_LENGTH) {
    delete storeEntry.thumbnail
  }

  delete storeEntry.image
  delete storeEntry.heatmap

  return storeEntry
}

function persistScans(scans) {
  const sanitized = scans.map(sanitizeScanForStorage)
  let working = sanitized

  while (working.length > 0) {
    try {
      localStorage.setItem(getUserStorageKey(), JSON.stringify(working))
      return working
    } catch (error) {
      if (!isQuotaError(error)) {
        throw error
      }
      working = working.slice(1)
    }
  }

  try {
    localStorage.setItem(getUserStorageKey(), '[]')
  } catch {
    // Ignore final storage failure and fall through to caller-friendly error below.
  }

  throw new Error('Browser storage is full. Older scan records were removed, but the new scan could not be saved.')
}

export function getScanPreview(scan) {
  return scan?.thumbnail || scan?.imageUrl || scan?.image || null
}

export function getScans() {
  try {
    const parsed = JSON.parse(localStorage.getItem(getUserStorageKey()) || '[]')
    if (!Array.isArray(parsed)) return []

    const sanitized = parsed.map(sanitizeScanForStorage)
    if (JSON.stringify(parsed) !== JSON.stringify(sanitized)) {
      persistScans(sanitized)
      return sanitized
    }

    return parsed
  } catch {
    return []
  }
}

export function saveScan(scan) {
  const scans = getScans()
  const savedScan = {
    ...scan,
    date: scan.date || new Date().toISOString(),
    analysisVersion: scan.analysisVersion || ANALYSIS_VERSION,
  }
  persistScans([...scans, savedScan])
  return savedScan
}

export function updateScan(index, nextScan) {
  const scans = getScans()
  if (index < 0 || index >= scans.length) return null

  const updatedScan = {
    ...scans[index],
    ...nextScan,
    analysisVersion: nextScan.analysisVersion || ANALYSIS_VERSION,
  }
  scans[index] = updatedScan
  persistScans(scans)
  return updatedScan
}

export function getProgressionMeta(prevSeverity = 'Normal', currSeverity = 'Normal') {
  const previousRank = SEV_RANK[prevSeverity] ?? 0
  const currentRank = SEV_RANK[currSeverity] ?? 0
  const delta = currentRank - previousRank

  if (delta < 0) {
    return { label: 'Improved', color: '#22c55e', icon: '↓' }
  }
  if (delta > 0) {
    return { label: 'Worsened', color: '#ef4444', icon: '↑' }
  }
  return { label: 'Stable', color: '#60a5fa', icon: '→' }
}
