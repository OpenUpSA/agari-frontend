export const COMMON_FIELDS = [
    'fasta_header_name',
    'fasta_file_name',
    'specimen_collector_sample_id',
    'biosample_accession',
    'sample_collected_by',
    'sample_collection_date',
    'purpose_of_sampling',
    'geo_loc_name_country',
    'geo_loc_name_state_province_territory',
    'isolate_id',
    'organism',
    'purpose_of_sequencing',
    'sequencing_date',
    'sequencing_instrument',
    'reference_genome_accession',
    'lineage_clade_name',
  ] as const
  
  export type CommonField = typeof COMMON_FIELDS[number]
  
  export const COMMON_FIELD_LABELS: Record<CommonField, string> = {
    fasta_header_name: 'FASTA Header',
    fasta_file_name: 'FASTA File',
    specimen_collector_sample_id: 'Sample ID',
    biosample_accession: 'BioSample Accession',
    sample_collected_by: 'Collected By',
    sample_collection_date: 'Collection Date',
    purpose_of_sampling: 'Sampling Purpose',
    geo_loc_name_country: 'Country',
    geo_loc_name_state_province_territory: 'State/Province',
    isolate_id: 'Isolate ID',
    organism: 'Organism',
    purpose_of_sequencing: 'Sequencing Purpose',
    sequencing_date: 'Sequencing Date',
    sequencing_instrument: 'Sequencing Instrument',
    reference_genome_accession: 'Reference Genome',
    lineage_clade_name: 'Lineage Name',
  }
  
  export const COMMON_FIELD_DEFAULTS: Record<CommonField, boolean> = {
    fasta_header_name: false,
    fasta_file_name: false,
    specimen_collector_sample_id: true,
    biosample_accession: false,
    sample_collected_by: false,
    sample_collection_date: true,
    purpose_of_sampling: false,
    geo_loc_name_country: true,
    geo_loc_name_state_province_territory: false,
    isolate_id: true,
    organism: true,
    purpose_of_sequencing: false,
    sequencing_date: false,
    sequencing_instrument: false,
    reference_genome_accession: false,
    lineage_clade_name: true,
  }
  
  export const COMMON_FIELD_GROUPS: Record<CommonField, string> = {
    fasta_header_name: 'Sample Identification',
    fasta_file_name: 'Sample Identification',
    specimen_collector_sample_id: 'Sample Identification',
    biosample_accession: 'Sample Identification',
    isolate_id: 'Sample Identification',
    
    sample_collected_by: 'Collection Details',
    sample_collection_date: 'Collection Details',
    purpose_of_sampling: 'Collection Details',
    
    geo_loc_name_country: 'Geographic Information',
    geo_loc_name_state_province_territory: 'Geographic Information',
    
    organism: 'Pathogen Information',
    lineage_clade_name: 'Pathogen Information',
    
    purpose_of_sequencing: 'Sequencing Information',
    sequencing_date: 'Sequencing Information',
    sequencing_instrument: 'Sequencing Information',
    reference_genome_accession: 'Sequencing Information',
  }