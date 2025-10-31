export type PathogenType = 'cholera' | 'klebsiella' | 'malaria_vector' | 'malaria_human' | 'mpox' | 'sarscov2'

export interface PathogenMetadata {
  name: string
  description: string
  icon?: string
}

export const PATHOGEN_METADATA: Record<PathogenType, PathogenMetadata> = {
  cholera: {
    name: 'Cholera',
    description: 'Vibrio cholerae surveillance data',
  },
  klebsiella: {
    name: 'Klebsiella',
    description: 'Klebsiella pneumoniae surveillance data',
  },
  malaria_vector: {
    name: 'Malaria (Vector)',
    description: 'Anopheles mosquito vector surveillance data',
  },
  malaria_human: {
    name: 'Malaria (Human)',
    description: 'Plasmodium species human surveillance data',
  },
  mpox: {
    name: 'Mpox',
    description: 'Monkeypox virus surveillance data',
  },
  sarscov2: {
    name: 'SARS-CoV-2',
    description: 'COVID-19 surveillance data',
  },
}

export interface CommonCaseData {
  id: string
  pathogenType: PathogenType
  fasta_header_name: string
  fasta_file_name: string
  specimen_collector_sample_id: string
  biosample_accession: string
  sample_collected_by: string
  sample_collection_date: string
  purpose_of_sampling: string
  geo_loc_name_country: string
  geo_loc_name_state_province_territory: string
  isolate_id: string
  organism: string
  purpose_of_sequencing: string
  sequencing_date: string
  sequencing_instrument: string
  reference_genome_accession: string
  lineage_clade_name: string
  subject_age_at_time_of_specimen_collection: number | string
  study_id: string
}

export type PathogenCaseRow = CommonCaseData & Record<string, any>