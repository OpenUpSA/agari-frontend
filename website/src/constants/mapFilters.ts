import type { PathogenType } from '@/components/custom/grid/pathogenColumns/types'

export type MapFilterFieldId =
  | 'all'
  | 'lineage'
  | 'lineage_name'
  | 'sequence_type'
  | 'serogroup'
  | 'serotype'
  | 'biotype'
  | 'gene_name'
  | 'drug_resistance'
  | 'diagnostic_resistance'
  | 'resistance_type'
  | 'resistance_mechanism'
  | 'other_lineages'
  | 'k_type'
  | 'o_type'
  | 'sequencing_type'
  | 'resistance_phenotype'

export type MapFilterField = {
  id: MapFilterFieldId
  title: string
  pluralTitle: string
  valueLabel: string
  description?: string
  // Until backend fields vary, all values use the lineage bucket; future keys can map to specific sources.
  sourceKey?: MapFilterFieldId | string
  sourceField?: string
}

export const MAP_FILTER_FIELDS: Record<MapFilterFieldId, MapFilterField> = {
  all: { id: 'all', title: 'Show all', pluralTitle: 'All', valueLabel: 'Value', sourceKey: 'all' },
  lineage: {
    id: 'lineage',
    title: 'Show lineages',
    pluralTitle: 'Lineages',
    valueLabel: 'Lineage',
    sourceKey: 'lineage',
    sourceField: 'lineage_clade_name.keyword',
  },
  lineage_name: {
    id: 'lineage_name',
    title: 'Show lineages',
    pluralTitle: 'Lineages',
    valueLabel: 'Lineage',
    sourceKey: 'lineage_name',
    sourceField: 'lineage_name.keyword',
  },
  sequence_type: {
    id: 'sequence_type',
    title: 'Show sequence type',
    pluralTitle: 'Sequence types',
    valueLabel: 'Sequence type',
    sourceKey: 'sequence_type',
    sourceField: 'sequence_type.keyword',
  },
  serogroup: {
    id: 'serogroup',
    title: 'Show serogroup',
    pluralTitle: 'Serogroups',
    valueLabel: 'Serogroup',
    sourceKey: 'serogroup',
    sourceField: 'serogroup.keyword',
  },
  serotype: {
    id: 'serotype',
    title: 'Show serotype',
    pluralTitle: 'Serotypes',
    valueLabel: 'Serotype',
    sourceKey: 'serotype',
    sourceField: 'serotype.keyword',
  },
  biotype: {
    id: 'biotype',
    title: 'Show biotype',
    pluralTitle: 'Biotypes',
    valueLabel: 'Biotype',
    sourceKey: 'biotype',
    sourceField: 'biotype.keyword',
  },
  gene_name: {
    id: 'gene_name',
    title: 'Show gene name',
    pluralTitle: 'Gene names',
    valueLabel: 'Gene name',
    sourceKey: 'gene_name',
    sourceField: 'gene_name_1.keyword',
  },
  drug_resistance: {
    id: 'drug_resistance',
    title: 'Show drug resistance',
    pluralTitle: 'Drug resistance',
    valueLabel: 'Drug resistance',
    sourceKey: 'drug_resistance',
    sourceField: 'drug_resistance_type.keyword',
  },
  diagnostic_resistance: {
    id: 'diagnostic_resistance',
    title: 'Show diagnostic resistance',
    pluralTitle: 'Diagnostic resistance',
    valueLabel: 'Diagnostic resistance',
    sourceKey: 'diagnostic_resistance',
    sourceField: 'diagnostic_resistance_type.keyword',
  },
  resistance_type: {
    id: 'resistance_type',
    title: 'Show resistance type',
    pluralTitle: 'Resistance types',
    valueLabel: 'Resistance type',
    sourceKey: 'resistance_type',
    sourceField: 'insecticide_resistance_type.keyword',
  },
  resistance_mechanism: {
    id: 'resistance_mechanism',
    title: 'Show resistance mechanism',
    pluralTitle: 'Resistance mechanisms',
    valueLabel: 'Resistance mechanism',
    sourceKey: 'resistance_mechanism',
    sourceField: 'insecticide_resistance_mechanism.keyword',
  },
  other_lineages: {
    id: 'other_lineages',
    title: 'Show other lineages',
    pluralTitle: 'Other lineages',
    valueLabel: 'Lineage',
    sourceKey: 'other_lineages',
    sourceField: 'other_lineage_clade_name.keyword',
  },
  k_type: {
    id: 'k_type',
    title: 'Show K-type',
    pluralTitle: 'K-types',
    valueLabel: 'K-type',
    sourceKey: 'k_type',
    sourceField: 'K_type.keyword',
  },
  o_type: {
    id: 'o_type',
    title: 'Show O-type',
    pluralTitle: 'O-types',
    valueLabel: 'O-type',
    sourceKey: 'o_type',
    sourceField: 'O_type.keyword',
  },
  sequencing_type: {
    id: 'sequencing_type',
    title: 'Show sequencing type',
    pluralTitle: 'Sequencing types',
    valueLabel: 'Sequencing type',
    sourceKey: 'sequencing_type',
    sourceField: 'sequence_type.keyword',
  },
  resistance_phenotype: {
    id: 'resistance_phenotype',
    title: 'Show resistance phenotype',
    pluralTitle: 'Resistance phenotypes',
    valueLabel: 'Resistance phenotype',
    sourceKey: 'resistance_phenotype',
    sourceField: 'antimicrobial_resistance_phenotype.keyword',
  },
}

export const PATHOGEN_MAP_FILTERS: Record<PathogenType, MapFilterFieldId[]> = {
  // NB: no 'all' for cholera/klebsiella/ecoli — 'all' has no sourceField, so
  // the region/count queries fall back to the lineage_clade_name rows, which
  // are empty for any pathogen without a clade field. Each list leads with a
  // field the schema defines, which becomes the default. Cholera's schema
  // has a free-text lineage_name, so lineages lead (UAT DASH-03).
  cholera: ['lineage_name', 'sequence_type', 'serogroup', 'serotype', 'biotype'],
  ecoli: ['lineage_name', 'serotype', 'o_type', 'sequence_type'],
  sarscov2: ['all', 'lineage', 'gene_name'],
  malaria_human: ['all', 'lineage', 'drug_resistance', 'diagnostic_resistance'],
  malaria_vector: ['all', 'lineage', 'resistance_type', 'resistance_mechanism'],
  mpox: ['all', 'lineage', 'other_lineages', 'gene_name'],
  klebsiella: ['k_type', 'o_type', 'sequencing_type', 'resistance_phenotype'],
}

export const DEFAULT_MAP_FILTER_OPTION: MapFilterFieldId = 'all'
