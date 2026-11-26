import { GlobalWorkerOptions, getDocument } from 'pdfjs-dist'

let workerConfigured = false

function ensureWorker() {
  if (workerConfigured) {
    return
  }

  GlobalWorkerOptions.workerSrc = new URL(
    'pdfjs-dist/build/pdf.worker.min.mjs',
    import.meta.url,
  ).toString()
  workerConfigured = true
}

/**
 * Renders the first page of a PDF to a PNG File for floor-plan upload.
 */
export async function rasterizePdfFirstPage(file: File): Promise<File> {
  ensureWorker()

  const data = await file.arrayBuffer()
  const pdf = await getDocument({ data }).promise
  const page = await pdf.getPage(1)
  const viewport = page.getViewport({ scale: 2 })

  const canvas = document.createElement('canvas')
  canvas.width = Math.floor(viewport.width)
  canvas.height = Math.floor(viewport.height)
  const context = canvas.getContext('2d')
  if (!context) {
    throw new Error('Could not create canvas context for PDF rasterization.')
  }

  await page.render({
    canvasContext: context,
    viewport,
    canvas,
  }).promise

  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (result) => {
        if (result) {
          resolve(result)
        } else {
          reject(new Error('Failed to encode PDF page as PNG.'))
        }
      },
      'image/png',
    )
  })

  const baseName = file.name.replace(/\.pdf$/i, '') || 'floor-plan'
  return new File([blob], `${baseName}.png`, { type: 'image/png' })
}

export function readImageDimensions(
  file: File,
): Promise<{ width: number; height: number }> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file)
    const image = new Image()
    image.onload = () => {
      URL.revokeObjectURL(url)
      resolve({ width: image.naturalWidth, height: image.naturalHeight })
    }
    image.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new Error('Could not read image dimensions.'))
    }
    image.src = url
  })
}
