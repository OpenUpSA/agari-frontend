import * as React from 'react'
import axios from 'axios'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ProjectSubmissionsPanel, type SubmissionRow } from '@/components/custom/project/ProjectSubmissionsPanel'
import { ViewSubmissionDataDialog } from '@/components/custom/project/submissions/ViewSubmissionDataDialog'
import { DownloadDetailsDialog } from '@/components/custom/project/submissions/DownloadDetailsDialog'
import { PublishedDetailsDialog } from '@/components/custom/project/submissions/PublishedDetailsDialog'

export interface ProjectSubmissionsScreenProps {
  projectId: string
}

export function ProjectSubmissionsScreen({ projectId }: ProjectSubmissionsScreenProps) {
  const qc = useQueryClient()

  // State for dialogs
  const [newOpen, setNewOpen] = React.useState(false)
  const [viewOpen, setViewOpen] = React.useState(false)
  const [downloadOpen, setDownloadOpen] = React.useState(false)
  const [publishedOpen, setPublishedOpen] = React.useState(false)
  const [selected, setSelected] = React.useState<string | null>(null)

  // Data for dialogs
  const [viewLoading, setViewLoading] = React.useState(false)
  const [viewData, setViewData] = React.useState<any | null>(null)

  const [downloadLoading, setDownloadLoading] = React.useState(false)
  const [downloadData, setDownloadData] = React.useState<any | null>(null)

  const [publishedLoading, setPublishedLoading] = React.useState(false)
  const [publishedData, setPublishedData] = React.useState<any | null>(null)

  // Fetch submissions
  const submissionsQuery = useQuery({
    queryKey: ['project', projectId, 'submissions'],
    queryFn: async (): Promise<SubmissionRow[]> => {
      const res = await axios.get(`http://localhost:3001/projects/${projectId}/submissions`)
      return (res.data?.submissions ?? []) as SubmissionRow[]
    },
  })

  // New upload mutation
  const uploadMutation = useMutation({
    mutationFn: async (payload: { name: string; notes?: string; technology: string }) => {
      const res = await axios.post(`http://localhost:3001/projects/${projectId}/submissions`, payload, {
        headers: { 'Content-Type': 'application/json' },
      })
      return res.data
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['project', projectId, 'submissions'] })
    },
  })

  // Handlers
  const handleUpload = (payload: { name: string; notes?: string; technology: string; files?: FileList | null }) => {
    const fileNames: string[] = []
    if (payload.files) {
      for (let i = 0; i < payload.files.length; i++) {
        fileNames.push(payload.files[i].name)
      }
    }
    
    uploadMutation.mutate({ 
      name: payload.name, 
      notes: payload.notes, 
      technology: payload.technology,
      files: fileNames
    })
    setNewOpen(false)
  }

  const fetchViewData = async (sid: string) => {
    setSelected(sid)
    setViewLoading(true)
    setViewOpen(true)
    try {
      const res = await axios.get(`http://localhost:3001/projects/${projectId}/submissions/${sid}/data`)
      setViewData(res.data)
    } finally {
      setViewLoading(false)
    }
  }

  const fetchDownloadDetails = async (sid: string) => {
    setSelected(sid)
    setDownloadLoading(true)
    setDownloadOpen(true)
    try {
      const res = await axios.get(`http://localhost:3001/projects/${projectId}/submissions/${sid}/details/download`)
      setDownloadData(res.data)
    } finally {
      setDownloadLoading(false)
    }
  }

  const fetchPublishedDetails = async (sid: string) => {
    setSelected(sid)
    setPublishedLoading(true)
    setPublishedOpen(true)
    try {
      const res = await axios.get(`http://localhost:3001/projects/${projectId}/submissions/${sid}/details/published`)
      setPublishedData(res.data)
    } finally {
      setPublishedLoading(false)
    }
  }

  const rows = (submissionsQuery.data ?? []) as SubmissionRow[]

  return (
    <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-6">
      <ProjectSubmissionsPanel
        projectId={projectId}
        rows={rows}
        loading={submissionsQuery.isLoading || uploadMutation.isPending}
        onUpload={handleUpload}
        onViewData={(sid) => fetchViewData(sid)}
        onDownloadDetails={(sid) => fetchDownloadDetails(sid)}
        onPublishedDetails={(sid) => fetchPublishedDetails(sid)}
      />

      <ViewSubmissionDataDialog
        open={viewOpen}
        onOpenChange={setViewOpen}
        projectId={projectId}
        submissionId={selected}
        loading={viewLoading}
        data={viewData}
        onRefresh={() => selected && fetchViewData(selected)}
      />

      <DownloadDetailsDialog
        open={downloadOpen}
        onOpenChange={setDownloadOpen}
        projectId={projectId}
        submissionId={selected}
        loading={downloadLoading}
        data={downloadData}
        onRefresh={() => selected && fetchDownloadDetails(selected)}
        onDownloadAll={() => {}}
      />

      <PublishedDetailsDialog
        open={publishedOpen}
        onOpenChange={setPublishedOpen}
        projectId={projectId}
        submissionId={selected}
        loading={publishedLoading}
        data={publishedData}
        onRefresh={() => selected && fetchPublishedDetails(selected)}
      />
    </div>
  )
}