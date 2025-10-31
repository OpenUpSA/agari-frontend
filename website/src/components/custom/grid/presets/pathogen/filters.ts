import { f } from '@/components/custom/grid/filters/builders'
import type { FilterSpec } from '@/components/custom/grid/filters/registry'
import type { PathogenRow } from './types'

/**
 * Pathogen filters preset — mirrors the prototype filter surface with minimal config.
 * Each entry uses one-line DSL helpers and accessors into PathogenRow.
 */
export function pathogenFilters(): FilterSpec<PathogenRow, any>[] {
  return [
    f.text<PathogenRow>('isolateId', { getValue: (r) => r.isolateId, gateByColumnVisibility: false }),
    f.text<PathogenRow>('sampleId', { getValue: (r) => r.sampleId, gateByColumnVisibility: false }),
    f.dateRange<PathogenRow>('collectionDate', { getValue: (r) => r.collectionDate, gateByColumnVisibility: false }),
    f.multiSelect<PathogenRow>('country', { getValue: (r) => r.country, gateByColumnVisibility: false }),
    f.multiSelect<PathogenRow>('clade', { getValue: (r) => r.clade, gateByColumnVisibility: false }),
    f.numberRange<PathogenRow>('subjectAge', { getValue: (r) => r.subjectAge, gateByColumnVisibility: false }),
    f.text<PathogenRow>('healthReportingFacility', { getValue: (r) => r.healthReportingFacility, gateByColumnVisibility: true }),
    f.text<PathogenRow>('caseIdentifier', { getValue: (r) => r.caseIdentifier, gateByColumnVisibility: true }),
    f.text<PathogenRow>('geoLocState', { getValue: (r) => r.geoLocState, gateByColumnVisibility: true }),
    f.text<PathogenRow>('geoLocCity', { getValue: (r) => r.geoLocCity, gateByColumnVisibility: true }),

    // Date ranges (inclusive end)
    f.dateRange<PathogenRow>('symptomOnset', { getValue: (r) => r.symptomOnset, gateByColumnVisibility: true }),
    f.dateRange<PathogenRow>('reportingDate', { getValue: (r) => r.reportingDate, gateByColumnVisibility: true }),
    f.dateRange<PathogenRow>('sampleRecievedDate', { getValue: (r) => r.sampleRecievedDate, gateByColumnVisibility: true }),
    f.dateRange<PathogenRow>('rdtTestDate', { getValue: (r) => r.rdtTestDate, gateByColumnVisibility: true }),
    f.dateRange<PathogenRow>('amrTestingDate', { getValue: (r) => r.amrTestingDate, gateByColumnVisibility: true }),
    f.dateRange<PathogenRow>('sequencingDate', { getValue: (r) => r.sequencingDate, gateByColumnVisibility: true }),

    // Multi-select (scalar exact match)
    f.multiSelect<PathogenRow>('hostGender', { getValue: (r) => r.hostGender, gateByColumnVisibility: true }),
    f.multiSelect<PathogenRow>('biospecimenType', { getValue: (r) => r.biospecimenType, gateByColumnVisibility: true }),
    f.multiSelect<PathogenRow>('rdtTestResult', { getValue: (r) => r.rdtTestResult, gateByColumnVisibility: true }),
    f.multiSelect<PathogenRow>('pcrSerogroup', { getValue: (r) => r.pcrSerogroup, gateByColumnVisibility: true }),
    f.multiSelect<PathogenRow>('subjectHealthStatus', { getValue: (r) => r.subjectHealthStatus, gateByColumnVisibility: true }),
    f.multiSelect<PathogenRow>('vaccinationStatus', { getValue: (r) => r.vaccinationStatus, gateByColumnVisibility: true }),
    f.multiSelect<PathogenRow>('collectionDevice', { getValue: (r) => r.collectionDevice, gateByColumnVisibility: true }),
    f.multiSelect<PathogenRow>('purposeOfSampling', { getValue: (r) => r.purposeOfSampling, gateByColumnVisibility: true }),
    f.multiSelect<PathogenRow>('pcrToxigenicity', { getValue: (r) => r.pcrToxigenicity, gateByColumnVisibility: true }),
    f.multiSelect<PathogenRow>('sequencingInstrument', { getValue: (r) => r.sequencingInstrument, gateByColumnVisibility: true }),
    f.multiSelect<PathogenRow>('subjectDiseaseOutcome', { getValue: (r) => r.subjectDiseaseOutcome, gateByColumnVisibility: true }),

    // Array multi-select (ANY-of)
    f.arrayAny<PathogenRow>('diagnosticTechnique', { getValue: (r) => r.diagnosticTechnique, gateByColumnVisibility: true }),
    f.arrayAny<PathogenRow>('signsAndSymptoms', { getValue: (r) => r.signsAndSymptoms, gateByColumnVisibility: true }),
    f.arrayAny<PathogenRow>('preExistingConditions', { getValue: (r) => r.preExistingConditions, gateByColumnVisibility: true }),
    f.arrayAny<PathogenRow>('resistanceGenes', { getValue: (r) => r.resistanceGenes, gateByColumnVisibility: true }),

    // Numeric ranges
    f.numberRange<PathogenRow>('sequencingDepth', { getValue: (r) => r.sequencingDepth, gateByColumnVisibility: true }),
    f.numberRange<PathogenRow>('percentGc', { getValue: (r) => r.percentGc, gateByColumnVisibility: true }),
    f.numberRange<PathogenRow>('phredQualityScore', { getValue: (r) => r.phredQualityScore, gateByColumnVisibility: true }),
    f.numberRange<PathogenRow>('n50', { getValue: (r) => r.n50, gateByColumnVisibility: true }),
    f.numberRange<PathogenRow>('readCoverage', { getValue: (r) => r.readCoverage, gateByColumnVisibility: true }),
    f.numberRange<PathogenRow>('contigCount', { getValue: (r) => r.contigCount, gateByColumnVisibility: true }),
    f.numberRange<PathogenRow>('assemblyGenomeSize', { getValue: (r) => r.assemblyGenomeSize, gateByColumnVisibility: true }),

    // Geo ranges (use fixed bounds if desired; let registry auto-derive otherwise)
    f.geoRange<PathogenRow>('latitude', {
      getValue: (r) => r.latitude,
      gateByColumnVisibility: true,
      // bounds: { min: -90, max: 90 },
    }),
    f.geoRange<PathogenRow>('longitude', {
      getValue: (r) => r.longitude,
      gateByColumnVisibility: true,
      // bounds: { min: -180, max: 180 },
    }),
  ]
}