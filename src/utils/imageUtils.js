export async function createThumbnail(dataUrl, maxWidth = 400) {
  return new Promise((resolve, reject) => {
    try {
      const img = new Image()
      img.onload = () => {
        const ratio = img.width / img.height
        let w = img.width
        let h = img.height
        if (w > maxWidth) {
          w = maxWidth
          h = Math.round(w / ratio)
        }
        const canvas = document.createElement('canvas')
        canvas.width = w
        canvas.height = h
        const ctx = canvas.getContext('2d')
        ctx.drawImage(img, 0, 0, w, h)
        // Use JPEG with moderate quality to reduce size further
        const thumb = canvas.toDataURL('image/jpeg', 0.7)
        resolve(thumb)
      }
      img.onerror = (err) => reject(err)
      img.src = dataUrl
    } catch (err) {
      reject(err)
    }
  })
}
