import { projectService } from '@/services/projectService'
import type { PathogenCaseRow } from '@/components/custom/grid/pathogenColumns/types'
import JSZip from 'jszip'

/**
 * Downloads isolate TSV metadata plus associated files for the given rows.
 */
export async function downloadIsolatesForRows(selectedRows: PathogenCaseRow[]) {
  const isolateIds = Array.from(
    new Set(
      selectedRows
        // .map((row) => (row.isolate_id || row.id || '').toString().trim())
        .map((row) => (row.id || '').toString().trim())
        .filter(Boolean)
    )
  )
  if (isolateIds.length === 0) return { missingSequences: [] }

  const triggerBlobDownload = (blob: Blob, filename: string) => {
    const url = window.URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = filename
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    window.URL.revokeObjectURL(url)
  }

  const preferredDate = new Date().toISOString().split('T')[0]

  const result = await projectService.downloadIsolates(isolateIds)
  if (typeof window === 'undefined') return

  const zip = new JSZip()
  const usedNames = new Set<string>()

  const ensureUniqueFilename = (filename: string) => {
    if (!usedNames.has(filename)) {
      usedNames.add(filename)
      return filename
    }

    const dotIndex = filename.lastIndexOf('.')
    const base = dotIndex > -1 ? filename.slice(0, dotIndex) : filename
    const ext = dotIndex > -1 ? filename.slice(dotIndex) : ''

    let counter = 1
    let candidate = `${base} (${counter})${ext}`
    while (usedNames.has(candidate)) {
      counter += 1
      candidate = `${base} (${counter})${ext}`
    }
    usedNames.add(candidate)
    return candidate
  }

  const filenameFromContentDisposition = (headerValue?: string | null) => {
    if (!headerValue) return null
    const match = headerValue.match(/filename\*?=(?:UTF-8'')?\"?([^\";]+)/i)
    if (match?.[1]) return decodeURIComponent(match[1])
    return null
  }

  const deriveFilename = (downloadUrl: string, fallback: string) => {
    try {
      const parsed = new URL(downloadUrl)
      const lastSegment = parsed.pathname.split('/').filter(Boolean).pop()
      if (lastSegment) return decodeURIComponent(lastSegment)
    } catch {
      // ignore parsing errors and use fallback
    }
    return fallback
  }

  const missingSequences: string[] = []

  const downloads = result?.download_links?.map(async (link, index) => {
    if (!link || !link.download_url) return

    const fallbackName =
      link.project_name && link.isolate_id
        ? `${link.project_name}_${link.isolate_id}.fasta`
        : `isolate_${link.isolate_id || index + 1}.fasta`

    try {
      const response = await fetch(link.download_url)
      if (!response.ok) {
        if (response.status === 404) {
          missingSequences.push(link.isolate_id || `Row ${index + 1}`)
          return
        }
        throw new Error(`Failed to fetch ${link.download_url}`)
      }

      const blob = await response.blob()
      const headerFilename = filenameFromContentDisposition(
        response.headers.get('content-disposition')
      )
      const derivedName = deriveFilename(link.download_url, fallbackName)

      let candidateName = headerFilename || derivedName
      // Ensure .fasta extension
      if (!candidateName.toLowerCase().endsWith('.fasta')) {
        const lastDot = candidateName.lastIndexOf('.')
        if (lastDot > -1) {
          candidateName = candidateName.substring(0, lastDot) + '.fasta'
        } else {
          candidateName = candidateName + '.fasta'
        }
      }

      const filename = ensureUniqueFilename(candidateName)

      zip.file(filename, blob)
    } catch (error) {
      // Keep the rest of the bundle available even if one file fails
      console.error('Failed to fetch isolate file', link, error)
      missingSequences.push(link.isolate_id || `Row ${index + 1}`)
    }
  }) || []

  if (result?.tsv_data) {
    zip.file(
      ensureUniqueFilename(`agari_data_export_${preferredDate}.tsv`),
      result.tsv_data
    )
  }

  await Promise.all(downloads)

  const archiveBlob = await zip.generateAsync({ type: 'blob' })
  triggerBlobDownload(archiveBlob, `agari_isolate_bundle_${preferredDate}.zip`)

  return { missingSequences }
}
