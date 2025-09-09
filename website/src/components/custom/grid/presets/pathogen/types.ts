export interface PathogenRow {
  // identity + context
  sampleId: string
  projectId?: string
  submissionId?: string
  pathogen?: string

  // collection + geo
  collectionDate?: string
  country?: string
  geoLocState?: string
  geoLocCity?: string
  latitude?: number
  longitude?: number

  // host
  hostGender?: 'Male' | 'Female' | 'Undefined' | string
  subjectAge?: number
  subjectHealthStatus?: 'Asymptomatic' | 'Deceased' | 'Healthy' | 'Recovered' | 'Symptomatic' | string
  symptomOnset?: string
  vaccinationStatus?: 'Fully Vaccinated' | 'Partially Vaccinated' | 'Not Vaccinated' | string
  subjectDiseaseOutcome?: 'Recovered' | 'Deceased' | 'Deteriorating' | 'Referred' | 'Absconded' | string
  preExistingConditions?: string[]
  signsAndSymptoms?: string[]

  // sample + diagnostics
  biospecimenType?: string
  collectionDevice?: string
  purposeOfSampling?: string
  diagnosticTechnique?: string[]
  rdtTestResult?: 'Positive' | 'Negative' | string
  pcrSerogroup?: 'Non-O1/O139' | 'O1' | 'O139' | string
  pcrToxigenicity?: 'Toxigenic' | 'Non-toxigenic' | string

  // admin/reporting
  healthReportingFacility?: string
  reportingDate?: string
  caseIdentifier?: string
  sampleRecievedDate?: string
  rdtTestDate?: string
  isolateId?: string
  amrTestingDate?: string

  // sequencing + qc
  sequencingInstrument?: string
  sequencingDate?: string
  clade?: string
  sequencingDepth?: number
  phredQualityScore?: number
  n50?: number
  percentGc?: number
  readCoverage?: number
  contigCount?: number
  assemblyGenomeSize?: number

  // amr
  resistanceGenes?: string[]
}