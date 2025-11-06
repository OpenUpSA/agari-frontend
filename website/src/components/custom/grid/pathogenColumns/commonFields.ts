export const COMMON_FIELDS = [
  'specimen_collector_sample_id',
  'biosample_accession',
  'sample_collected_by',
  'sample_collection_date',
  'purpose_of_sampling',
  'geo_loc_name_country',
  'geo_loc_name_state_province_territory',
  'isolate_id',
  'fasta_header_name',
  'fasta_file_name',
  'purpose_of_sequencing',
  'sequencing_date',
  'sequencing_instrument',
  'reference_genome_accession',
] as const

export type CommonField = typeof COMMON_FIELDS[number]

// Universal defaults
export const UNIVERSAL_FILTER_DEFAULTS = [
  'geo_loc_name_country',
  'geo_loc_name_state_province_territory',
  'host_disease',
  'host_scientific_name',
  'isolate_id',
  'organism',
  'purpose_of_sampling',
  'purpose_of_sequencing',
  'sample_collected_by',
  'sample_collection_date',
  'second_host_scientific_name',
  'sequenced_by',
  'sequencing_instrument',
  'specimen_source_material_category',
  'specimen_collector_sample_id',
  'study_id',
] as const

export type UniversalFilterDefault = typeof UNIVERSAL_FILTER_DEFAULTS[number]

export function isUniversalDefault(fieldId: string): boolean {
  return UNIVERSAL_FILTER_DEFAULTS.includes(fieldId as UniversalFilterDefault)
}

export const COMMON_FIELD_LABELS: Record<CommonField, string> = {
  specimen_collector_sample_id: 'Sample ID',
  biosample_accession: 'BioSample Accession',
  sample_collected_by: 'Collected By',
  sample_collection_date: 'Collection Date',
  purpose_of_sampling: 'Sampling Purpose',
  geo_loc_name_country: 'Country',
  geo_loc_name_state_province_territory: 'State/Province',
  isolate_id: 'Isolate ID',
  fasta_header_name: 'FASTA Header',
  fasta_file_name: 'FASTA File',
  purpose_of_sequencing: 'Sequencing Purpose',
  sequencing_date: 'Sequencing Date',
  sequencing_instrument: 'Sequencing Instrument',
  reference_genome_accession: 'Reference Genome',
}

export const COMMON_FIELD_DEFAULTS: Record<CommonField, boolean> = {
  specimen_collector_sample_id: true,
  biosample_accession: false,
  sample_collected_by: true,
  sample_collection_date: true,
  purpose_of_sampling: true,
  geo_loc_name_country: true,
  geo_loc_name_state_province_territory: true,
  isolate_id: true,
  fasta_header_name: false,
  fasta_file_name: false,
  purpose_of_sequencing: true,
  sequencing_date: false,
  sequencing_instrument: true,
  reference_genome_accession: false,
}

export const COMMON_FIELD_GROUPS: Record<CommonField, string> = {
  specimen_collector_sample_id: 'Sample Identification',
  biosample_accession: 'Sample Identification',
  isolate_id: 'Sample Identification',
  fasta_header_name: 'Sample Identification',
  fasta_file_name: 'Sample Identification',
  
  sample_collected_by: 'Collection Details',
  sample_collection_date: 'Collection Details',
  purpose_of_sampling: 'Collection Details',
  
  geo_loc_name_country: 'Geographic Information',
  geo_loc_name_state_province_territory: 'Geographic Information',
  
  purpose_of_sequencing: 'Sequencing Information',
  sequencing_date: 'Sequencing Information',
  sequencing_instrument: 'Sequencing Information',
  reference_genome_accession: 'Sequencing Information',
}
