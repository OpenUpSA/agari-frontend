import { f } from '@/components/custom/grid/filters/builders'
import type { FilterSpec } from '@/components/custom/grid/filters/registry'
import type { PathogenRow } from './types'

/**
 * Pathogen filters preset — mirrors the prototype filter surface with minimal config.
 * Each entry uses one-line DSL helpers and accessors into PathogenRow.
 */
export function pathogenFilters(): FilterSpec<PathogenRow, any>[] {
  return [
    // Text (scalar)
    f.text<PathogenRow>('sampleId', { getValue: (r) => r.sampleId }),
    f.text<PathogenRow>('healthReportingFacility', { getValue: (r) => r.healthReportingFacility }),
    f.text<PathogenRow>('caseIdentifier', { getValue: (r) => r.caseIdentifier }),
    f.text<PathogenRow>('geoLocState', { getValue: (r) => r.geoLocState }),
    f.text<PathogenRow>('geoLocCity', { getValue: (r) => r.geoLocCity }),
    f.text<PathogenRow>('isolateId', { getValue: (r) => r.isolateId }),

    // Date ranges (inclusive end)
    f.dateRange<PathogenRow>('collectionDate', { getValue: (r) => r.collectionDate }),
    f.dateRange<PathogenRow>('symptomOnset', { getValue: (r) => r.symptomOnset }),
    f.dateRange<PathogenRow>('reportingDate', { getValue: (r) => r.reportingDate }),
    f.dateRange<PathogenRow>('sampleRecievedDate', { getValue: (r) => r.sampleRecievedDate }),
    f.dateRange<PathogenRow>('rdtTestDate', { getValue: (r) => r.rdtTestDate }),
    f.dateRange<PathogenRow>('amrTestingDate', { getValue: (r) => r.amrTestingDate }),
    f.dateRange<PathogenRow>('sequencingDate', { getValue: (r) => r.sequencingDate }),

    // Multi-select (scalar exact match)
    f.multiSelect<PathogenRow>('country', { getValue: (r) => r.country }),
    f.multiSelect<PathogenRow>('clade', { getValue: (r) => r.clade }),
    f.multiSelect<PathogenRow>('hostGender', { getValue: (r) => r.hostGender }),
    f.multiSelect<PathogenRow>('biospecimenType', { getValue: (r) => r.biospecimenType }),
    f.multiSelect<PathogenRow>('rdtTestResult', { getValue: (r) => r.rdtTestResult }),
    f.multiSelect<PathogenRow>('pcrSerogroup', { getValue: (r) => r.pcrSerogroup }),
    f.multiSelect<PathogenRow>('subjectHealthStatus', { getValue: (r) => r.subjectHealthStatus }),
    f.multiSelect<PathogenRow>('vaccinationStatus', { getValue: (r) => r.vaccinationStatus }),
    f.multiSelect<PathogenRow>('collectionDevice', { getValue: (r) => r.collectionDevice }),
    f.multiSelect<PathogenRow>('purposeOfSampling', { getValue: (r) => r.purposeOfSampling }),
    f.multiSelect<PathogenRow>('pcrToxigenicity', { getValue: (r) => r.pcrToxigenicity }),
    f.multiSelect<PathogenRow>('sequencingInstrument', { getValue: (r) => r.sequencingInstrument }),
    f.multiSelect<PathogenRow>('subjectDiseaseOutcome', { getValue: (r) => r.subjectDiseaseOutcome }),

    // Array multi-select (ANY-of)
    f.arrayAny<PathogenRow>('diagnosticTechnique', { getValue: (r) => r.diagnosticTechnique }),
    f.arrayAny<PathogenRow>('signsAndSymptoms', { getValue: (r) => r.signsAndSymptoms }),
    f.arrayAny<PathogenRow>('preExistingConditions', { getValue: (r) => r.preExistingConditions }),
    f.arrayAny<PathogenRow>('resistanceGenes', { getValue: (r) => r.resistanceGenes }),

    // Numeric ranges
    f.numberRange<PathogenRow>('subjectAge', { getValue: (r) => r.subjectAge }),
    f.numberRange<PathogenRow>('sequencingDepth', { getValue: (r) => r.sequencingDepth }),
    f.numberRange<PathogenRow>('percentGc', { getValue: (r) => r.percentGc }),
    f.numberRange<PathogenRow>('phredQualityScore', { getValue: (r) => r.phredQualityScore }),
    f.numberRange<PathogenRow>('n50', { getValue: (r) => r.n50 }),
    f.numberRange<PathogenRow>('readCoverage', { getValue: (r) => r.readCoverage }),
    f.numberRange<PathogenRow>('contigCount', { getValue: (r) => r.contigCount }),
    f.numberRange<PathogenRow>('assemblyGenomeSize', { getValue: (r) => r.assemblyGenomeSize }),

    // Geo ranges (use fixed bounds if desired; let registry auto-derive otherwise)
    f.geoRange<PathogenRow>('latitude', {
      getValue: (r) => r.latitude,
      // bounds: { min: -90, max: 90 },
    }),
    f.geoRange<PathogenRow>('longitude', {
      getValue: (r) => r.longitude,
      // bounds: { min: -180, max: 180 },
    }),
  ]
}