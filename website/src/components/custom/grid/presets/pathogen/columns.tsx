import * as React from 'react'
import type { ColumnDef } from '@/components/custom/grid/useDataGrid'
import { c } from '@/components/custom/grid/columns'
import type { PathogenRow } from './types'

/**
 * Pathogen columns preset
 * - Adds group labels for Column Manager (replicates prototype groupings)
 * - Curates a small default visible set (others hiddenByDefault) to avoid rows of filters
 */
export function pathogenColumns(): ColumnDef<PathogenRow>[] {
  const badgeList = (vals?: unknown) => {
    if (!Array.isArray(vals) || vals.length === 0) return <span className="text-gray-500">—</span>
    return (
      <div className="flex flex-wrap gap-1">
        {(vals as unknown[]).map((v, i) => (
          <span
            key={String(v) + i}
            className="px-2 py-0.5 text-xs font-medium bg-gray-100 text-gray-800 rounded-lg dark:bg-gray-700 dark:text-gray-300"
          >
            {String(v)}
          </span>
        ))}
      </div>
    )
  }

  const dateCell = (_row: PathogenRow, value: unknown) => (
    <span className="text-gray-600 dark:text-gray-300">{value ? new Date(String(value)).toLocaleDateString() : '—'}</span>
  )

  // Group labels aligned with prototype
  const g1 = 'Sample ID & Location'
  const g2 = 'Collection Details'
  const g3 = 'Host Information'
  const g4 = 'Clinical Status'
  const g5 = 'AMR'
  const g6 = 'Diagnostic Information'
  const g7 = 'Test Results'
  const g8 = 'Sequencing Run'
  const g9 = 'QC Metrics'

  // Default visible set aligned with prototype “quick view”
  const VISIBLE = new Set(['sampleId', 'collectionDate', 'country', 'clade', 'subjectAge', 'resistanceGenes'])

  const withMeta = <K extends keyof PathogenRow>(col: ColumnDef<PathogenRow>, key: K, group: string) => ({
    ...col,
    group,
    hiddenByDefault: !VISIBLE.has(String(key)),
  })

  return [
    // g1 Identity + location
    withMeta({ ...c.text<PathogenRow>('sampleId', 'Sample ID'), sortable: false }, 'sampleId', g1),
    withMeta(c.date<PathogenRow>('collectionDate', 'Collection Date', { renderCell: dateCell }), 'collectionDate', g1),
    withMeta(c.text<PathogenRow>('country', 'Country'), 'country', g1),
    withMeta(c.text<PathogenRow>('clade', 'Clade'), 'clade', g1),
    withMeta(c.text<PathogenRow>('geoLocState', 'State/Province'), 'geoLocState', g1),
    withMeta(c.text<PathogenRow>('geoLocCity', 'City'), 'geoLocCity', g1),
    withMeta(c.number<PathogenRow>('latitude', 'Latitude'), 'latitude', g1),
    withMeta(c.number<PathogenRow>('longitude', 'Longitude'), 'longitude', g1),

    // g2 Collection Details
    withMeta(c.date<PathogenRow>('sampleRecievedDate', 'Sample Received', { renderCell: dateCell }), 'sampleRecievedDate', g2),
    withMeta(c.text<PathogenRow>('collectionDevice', 'Collection Device'), 'collectionDevice', g2),
    withMeta(c.text<PathogenRow>('biospecimenType', 'Biospecimen Type'), 'biospecimenType', g2),
    withMeta(c.text<PathogenRow>('purposeOfSampling', 'Purpose Of Sampling'), 'purposeOfSampling', g2),

    // g3 Host
    withMeta(c.text<PathogenRow>('hostGender', 'Host Gender'), 'hostGender', g3),
    withMeta(c.number<PathogenRow>('subjectAge', 'Subject Age'), 'subjectAge', g3),

    // g4 Clinical Status
    withMeta(c.text<PathogenRow>('subjectHealthStatus', 'Health Status'), 'subjectHealthStatus', g4),
    withMeta(c.date<PathogenRow>('symptomOnset', 'Symptom Onset', { renderCell: dateCell }), 'symptomOnset', g4),
    withMeta(c.text<PathogenRow>('vaccinationStatus', 'Vaccination'), 'vaccinationStatus', g4),
    withMeta(c.text<PathogenRow>('subjectDiseaseOutcome', 'Disease Outcome'), 'subjectDiseaseOutcome', g4),
    withMeta({ ...c.key<PathogenRow>('signsAndSymptoms', 'Signs & Symptoms'), renderCell: (row) => badgeList(row.signsAndSymptoms), sortable: true, sortType: 'text' }, 'signsAndSymptoms', g4),
    withMeta({ ...c.key<PathogenRow>('preExistingConditions', 'Pre-existing Conditions'), renderCell: (row) => badgeList(row.preExistingConditions), sortable: true, sortType: 'text' }, 'preExistingConditions', g4),

    // g5 AMR
    withMeta(c.date<PathogenRow>('amrTestingDate', 'AMR Test Date', { renderCell: dateCell }), 'amrTestingDate', g5),
    withMeta({ ...c.key<PathogenRow>('resistanceGenes', 'Resistance Genes'), renderCell: (row) => badgeList(row.resistanceGenes), sortable: false, sortType: 'text' }, 'resistanceGenes', g5),

    // g6 Diagnostic Information
    withMeta(c.text<PathogenRow>('healthReportingFacility', 'Reporting Facility'), 'healthReportingFacility', g6),
    withMeta(c.date<PathogenRow>('reportingDate', 'Reporting Date', { renderCell: dateCell }), 'reportingDate', g6),
    withMeta(c.text<PathogenRow>('caseIdentifier', 'Case ID'), 'caseIdentifier', g6),
    withMeta(c.text<PathogenRow>('isolateId', 'Isolate ID'), 'isolateId', g6),

    // g7 Test Results
    withMeta({ ...c.key<PathogenRow>('diagnosticTechnique', 'Diagnostic Technique'), renderCell: (row) => badgeList(row.diagnosticTechnique), sortable: true, sortType: 'text' }, 'diagnosticTechnique', g7),
    withMeta(c.text<PathogenRow>('rdtTestResult', 'RDT Result'), 'rdtTestResult', g7),
    withMeta(c.date<PathogenRow>('rdtTestDate', 'RDT Date', { renderCell: dateCell }), 'rdtTestDate', g7),
    withMeta(c.text<PathogenRow>('pcrSerogroup', 'PCR Serogroup'), 'pcrSerogroup', g7),
    withMeta(c.text<PathogenRow>('pcrToxigenicity', 'Toxigenicity'), 'pcrToxigenicity', g7),

    // g8 Sequencing Run
    withMeta(c.text<PathogenRow>('sequencingInstrument', 'Seq. Instrument'), 'sequencingInstrument', g8),
    withMeta(c.date<PathogenRow>('sequencingDate', 'Sequencing Date', { renderCell: dateCell }), 'sequencingDate', g8),

    // g9 QC Metrics
    withMeta(c.number<PathogenRow>('sequencingDepth', 'Seq. Depth'), 'sequencingDepth', g9),
    withMeta(c.number<PathogenRow>('phredQualityScore', 'Phred Score'), 'phredQualityScore', g9),
    withMeta(c.number<PathogenRow>('n50', 'N50'), 'n50', g9),
    withMeta(c.number<PathogenRow>('percentGc', '% GC'), 'percentGc', g9),
    withMeta(c.number<PathogenRow>('readCoverage', 'Read Coverage'), 'readCoverage', g9),
    withMeta(c.number<PathogenRow>('contigCount', 'Contig Count'), 'contigCount', g9),
    withMeta(c.number<PathogenRow>('assemblyGenomeSize', 'Assembly Size'), 'assemblyGenomeSize', g9),
  ]
}