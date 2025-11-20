import { projectService } from '@/services/projectService'
import type { PathogenCaseRow } from '@/components/custom/grid/pathogenColumns/types'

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
  if (isolateIds.length === 0) return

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

  const triggerUrlDownload = (url: string, filename?: string) => {
    const link = document.createElement('a')
    link.href = url
    if (filename) link.download = filename
    link.target = '_blank'
    link.rel = 'noopener noreferrer'
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }

  const result = await projectService.downloadIsolates(isolateIds)
  if (typeof window === 'undefined') return

  if (result?.tsv_data) {
    const tsvBlob = new Blob([result.tsv_data], {
      type: 'text/tab-separated-values;charset=utf-8;',
    })
    triggerBlobDownload(
      tsvBlob,
      `agari_data_export_${new Date().toISOString().split('T')[0]}.tsv`
    )
  }

  result?.download_links?.forEach((link, index) => {
    if (!link || !link.download_url) return

    const fallbackName =
      link.project_name && link.isolate_id
        ? `${link.project_name}_${link.isolate_id}`
        : `isolate_${link.isolate_id || index + 1}`

    let derivedName = fallbackName
    try {
      const parsed = new URL(link.download_url)
      const lastSegment = parsed.pathname.split('/').filter(Boolean).pop()
      if (lastSegment) derivedName = decodeURIComponent(lastSegment)
    } catch {
      // ignore parsing errors and use fallbackName
    }

    triggerUrlDownload(link.download_url, derivedName)
  })
}
