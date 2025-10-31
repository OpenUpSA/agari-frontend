import type { ColumnDef } from '@/components/custom/grid/useDataGrid'
import type { FilterSpec } from '@/components/custom/grid/filters/registry'
import { c } from '@/components/custom/grid/columns'
import type { CommonCaseData } from './types'

export interface KlebsiellaSpecificData {
  // Database Identifiers
  sra_accession: string

  // Sample collection and processing
  sample_receive_date: string
  specimen_source_material_category: string
  specimen_source_context: string
  biospecimen: string
  other_biospecimen: string

  // Geographic Location (additional to common)
  geo_loc_name_city: string
  geo_loc_latitude: number | string
  geo_loc_longitude: number | string

  // Host Information
  host_scientific_name: string
  other_host_scientific_name: string
  host_age_bin: string
  host_age: number | string
  host_age_unit: string
  subject_sex: string
  infection_acquisition: string
  finding_by_cause: string
  host_disease: string
  other_host_disease: string
  host_disease_outcome: string
  host_health_state: string

  // Bioinformatics and QC metrics
  assembly_method: string
  sequence_assembly_software_name: string
  sequence_assembly_software_version: string
  depth_of_coverage: number | string
  assembly_genome_size: number | string
  n50: number | string
  number_of_contigs: number | string
  percent_gc: number | string

  // Molecular typing method
  k_type: string
  o_type: string
  wzi: string
  sequence_typing_method: string
  sequence_type: string

  // Phenotypic AMR results (18 total)
  amikacin_resistance_phenotype: string
  gentamycin_resistance_phenotype: string
  tobramycin_resistance_phenotype: string
  ampicillin_sulbactam_resistance_phenotype: string
  aztreonam_resistance_phenotype: string
  ceftazidime_resistance_phenotype: string
  ceftriaxone_resistance_phenotype: string
  cefepime_resistance_phenotype: string
  ceftazidime_avibactam_resistance_phenotype: string
  ceftolozane_tazobactam_resistance_phenotype: string
  ertapenem_resistance_phenotype: string
  imipenem_resistance_phenotype: string
  meropenem_resistance_phenotype: string
  ciprofloxacin_resistance_phenotype: string
  levofloxacin_resistance_phenotype: string
  piperacillin_tazobactam_resistance_phenotype: string
  trimethoprim_sulfamethoxazole_resistance_phenotype: string
  tetracycline_resistance_phenotype: string
  tigecycline_resistance_phenotype: string

  // Functional genomic features
  resistance_genes: string
  other_resistance_gene: string
  virulence_factor_gene: string
  other_virulence_factor_gene: string
  antimicrobial_resistant_plasmid_type: string
  other_antimicrobial_resistant_plasmid_type: string
}

export type KlebsiellaCaseRow = CommonCaseData & Partial<KlebsiellaSpecificData>

export function getKlebsiellaSpecificColumns(): ColumnDef<KlebsiellaCaseRow>[] {
  return [
    // Database Identifiers
    c.text<KlebsiellaCaseRow>('sra_accession', 'SRA Accession', { showByDefault: false, group: 'Sample Identification' }),

    // Sample Collection Details
    c.date<KlebsiellaCaseRow>('sample_receive_date', 'Sample Received', { showByDefault: false, group: 'Collection Details' }),
    c.text<KlebsiellaCaseRow>('specimen_source_material_category', 'Source Material', { showByDefault: false, group: 'Collection Details' }),
    c.text<KlebsiellaCaseRow>('specimen_source_context', 'Source Context', { showByDefault: false, group: 'Collection Details' }),
    c.text<KlebsiellaCaseRow>('biospecimen', 'Biospecimen', { showByDefault: false, group: 'Collection Details' }),
    c.text<KlebsiellaCaseRow>('other_biospecimen', 'Other Biospecimen', { showByDefault: false, group: 'Collection Details' }),

    // Geographic Information (additional to common)
    c.text<KlebsiellaCaseRow>('geo_loc_name_city', 'City', { showByDefault: false, group: 'Geographic Information' }),
    c.number<KlebsiellaCaseRow>('geo_loc_latitude', 'Latitude', { showByDefault: false, group: 'Geographic Information' }),
    c.number<KlebsiellaCaseRow>('geo_loc_longitude', 'Longitude', { showByDefault: false, group: 'Geographic Information' }),

    // Host Information
    c.text<KlebsiellaCaseRow>('host_scientific_name', 'Scientific Name', { showByDefault: false, group: 'Host Information' }),
    c.text<KlebsiellaCaseRow>('other_host_scientific_name', 'Other Scientific Name', { showByDefault: false, group: 'Host Information' }),
    c.text<KlebsiellaCaseRow>('host_age_bin', 'Age Bin', { showByDefault: false, group: 'Host Information' }),
    c.number<KlebsiellaCaseRow>('host_age', 'Host Age', { showByDefault: false, group: 'Host Information' }),
    c.text<KlebsiellaCaseRow>('host_age_unit', 'Age Unit', { showByDefault: false, group: 'Host Information' }),
    c.text<KlebsiellaCaseRow>('subject_sex', 'Subject Sex', { showByDefault: false, group: 'Host Information' }),
    c.text<KlebsiellaCaseRow>('infection_acquisition', 'Infection Acquisition', { showByDefault: false, group: 'Host Information' }),
    c.text<KlebsiellaCaseRow>('finding_by_cause', 'Cause Finding', { showByDefault: false, group: 'Host Information' }),
    c.text<KlebsiellaCaseRow>('host_disease', 'Disease', { showByDefault: false, group: 'Host Information' }),
    c.text<KlebsiellaCaseRow>('other_host_disease', 'Other Disease', { showByDefault: false, group: 'Host Information' }),
    c.text<KlebsiellaCaseRow>('host_disease_outcome', 'Disease Outcome', { showByDefault: false, group: 'Host Information' }),
    c.text<KlebsiellaCaseRow>('host_health_state', 'Health State', { showByDefault: false, group: 'Host Information' }),

    // Bioinformatics & QC
    c.text<KlebsiellaCaseRow>('assembly_method', 'Assembly Method', { showByDefault: false, group: 'Sequencing Quality' }),
    c.text<KlebsiellaCaseRow>('sequence_assembly_software_name', 'Assembly Software', { showByDefault: false, group: 'Sequencing Quality' }),
    c.text<KlebsiellaCaseRow>('sequence_assembly_software_version', 'Software Version', { showByDefault: false, group: 'Sequencing Quality' }),
    c.number<KlebsiellaCaseRow>('depth_of_coverage', 'Coverage Depth', { showByDefault: false, group: 'Sequencing Quality' }),
    c.number<KlebsiellaCaseRow>('assembly_genome_size', 'Genome Size', { showByDefault: false, group: 'Sequencing Quality' }),
    c.number<KlebsiellaCaseRow>('n50', 'N50 Value', { showByDefault: false, group: 'Sequencing Quality' }),
    c.number<KlebsiellaCaseRow>('number_of_contigs', 'Contig Count', { showByDefault: false, group: 'Sequencing Quality' }),
    c.number<KlebsiellaCaseRow>('percent_gc', 'GC Content', { showByDefault: false, group: 'Sequencing Quality' }),

    // Molecular Typing
    c.text<KlebsiellaCaseRow>('k_type', 'Capsule Type', { showByDefault: false, group: 'Molecular Typing' }),
    c.text<KlebsiellaCaseRow>('o_type', 'O Antigen', { showByDefault: false, group: 'Molecular Typing' }),
    c.text<KlebsiellaCaseRow>('wzi', 'wzi Allele', { showByDefault: false, group: 'Molecular Typing' }),
    c.text<KlebsiellaCaseRow>('sequence_typing_method', 'Typing Method', { showByDefault: false, group: 'Molecular Typing' }),
    c.text<KlebsiellaCaseRow>('sequence_type', 'Sequence Type', { showByDefault: false, group: 'Molecular Typing' }),

    // AMR Results (18 total)
    c.text<KlebsiellaCaseRow>('amikacin_resistance_phenotype', 'Amikacin', { showByDefault: false, group: 'Antimicrobial Resistance' }),
    c.text<KlebsiellaCaseRow>('gentamycin_resistance_phenotype', 'Gentamicin', { showByDefault: false, group: 'Antimicrobial Resistance' }),
    c.text<KlebsiellaCaseRow>('tobramycin_resistance_phenotype', 'Tobramycin', { showByDefault: false, group: 'Antimicrobial Resistance' }),
    c.text<KlebsiellaCaseRow>('ampicillin_sulbactam_resistance_phenotype', 'Ampicillin/Sulbactam', { showByDefault: false, group: 'Antimicrobial Resistance' }),
    c.text<KlebsiellaCaseRow>('aztreonam_resistance_phenotype', 'Aztreonam', { showByDefault: false, group: 'Antimicrobial Resistance' }),
    c.text<KlebsiellaCaseRow>('ceftazidime_resistance_phenotype', 'Ceftazidime', { showByDefault: false, group: 'Antimicrobial Resistance' }),
    c.text<KlebsiellaCaseRow>('ceftriaxone_resistance_phenotype', 'Ceftriaxone', { showByDefault: false, group: 'Antimicrobial Resistance' }),
    c.text<KlebsiellaCaseRow>('cefepime_resistance_phenotype', 'Cefepime', { showByDefault: false, group: 'Antimicrobial Resistance' }),
    c.text<KlebsiellaCaseRow>('ceftazidime_avibactam_resistance_phenotype', 'Ceftazidime/Avibactam', { showByDefault: false, group: 'Antimicrobial Resistance' }),
    c.text<KlebsiellaCaseRow>('ceftolozane_tazobactam_resistance_phenotype', 'Ceftolozane/Tazobactam', { showByDefault: false, group: 'Antimicrobial Resistance' }),
    c.text<KlebsiellaCaseRow>('ertapenem_resistance_phenotype', 'Ertapenem', { showByDefault: false, group: 'Antimicrobial Resistance' }),
    c.text<KlebsiellaCaseRow>('imipenem_resistance_phenotype', 'Imipenem', { showByDefault: false, group: 'Antimicrobial Resistance' }),
    c.text<KlebsiellaCaseRow>('meropenem_resistance_phenotype', 'Meropenem', { showByDefault: false, group: 'Antimicrobial Resistance' }),
    c.text<KlebsiellaCaseRow>('ciprofloxacin_resistance_phenotype', 'Ciprofloxacin', { showByDefault: false, group: 'Antimicrobial Resistance' }),
    c.text<KlebsiellaCaseRow>('levofloxacin_resistance_phenotype', 'Levofloxacin', { showByDefault: false, group: 'Antimicrobial Resistance' }),
    c.text<KlebsiellaCaseRow>('piperacillin_tazobactam_resistance_phenotype', 'Piperacillin/Tazobactam', { showByDefault: false, group: 'Antimicrobial Resistance' }),
    c.text<KlebsiellaCaseRow>('trimethoprim_sulfamethoxazole_resistance_phenotype', 'Trimethoprim/Sulfamethoxazole', { showByDefault: false, group: 'Antimicrobial Resistance' }),
    c.text<KlebsiellaCaseRow>('tetracycline_resistance_phenotype', 'Tetracycline', { showByDefault: false, group: 'Antimicrobial Resistance' }),
    c.text<KlebsiellaCaseRow>('tigecycline_resistance_phenotype', 'Tigecycline', { showByDefault: false, group: 'Antimicrobial Resistance' }),

    // Genomic Features
    c.text<KlebsiellaCaseRow>('resistance_genes', 'Resistance Genes', { showByDefault: false, group: 'Genomic Features' }),
    c.text<KlebsiellaCaseRow>('other_resistance_gene', 'Other Resistance Gene', { showByDefault: false, group: 'Genomic Features' }),
    c.text<KlebsiellaCaseRow>('virulence_factor_gene', 'Virulence Genes', { showByDefault: false, group: 'Genomic Features' }),
    c.text<KlebsiellaCaseRow>('other_virulence_factor_gene', 'Other Virulence Gene', { showByDefault: false, group: 'Genomic Features' }),
    c.text<KlebsiellaCaseRow>('antimicrobial_resistant_plasmid_type', 'Resistant Plasmid', { showByDefault: false, group: 'Genomic Features' }),
    c.text<KlebsiellaCaseRow>('other_antimicrobial_resistant_plasmid_type', 'Other Resistant Plasmid', { showByDefault: false, group: 'Genomic Features' }),
  ]
}

export function getKlebsiellaSpecificFilters<T extends KlebsiellaCaseRow>(): FilterSpec<T, any>[] {
  return [
    // Sample Collection (filterable fields from spec)
    {
      id: 'specimen_source_material_category',
      type: 'multiSelect' as const,
      defaultValue: new Set<string>(),
      getValue: (r: T) => (r as any).specimen_source_material_category,
      gateByColumnVisibility: true,
    },
    {
      id: 'biospecimen',
      type: 'multiSelect' as const,
      defaultValue: new Set<string>(),
      getValue: (r: T) => (r as any).biospecimen,
      gateByColumnVisibility: true,
    },

    // Host Information (filterable fields from spec)
    {
      id: 'host_age_bin',
      type: 'multiSelect' as const,
      defaultValue: new Set<string>(),
      getValue: (r: T) => (r as any).host_age_bin,
      gateByColumnVisibility: true,
    },
    {
      id: 'subject_sex',
      type: 'multiSelect' as const,
      defaultValue: new Set<string>(),
      getValue: (r: T) => (r as any).subject_sex,
      gateByColumnVisibility: true,
    },

    // Molecular Typing
    {
      id: 'k_type',
      type: 'multiSelect' as const,
      defaultValue: new Set<string>(),
      getValue: (r: T) => (r as any).k_type,
      gateByColumnVisibility: true,
    },
    {
      id: 'o_type',
      type: 'multiSelect' as const,
      defaultValue: new Set<string>(),
      getValue: (r: T) => (r as any).o_type,
      gateByColumnVisibility: true,
    },
    {
      id: 'amikacin_resistance_phenotype',
      type: 'multiSelect' as const,
      defaultValue: new Set<string>(),
      getValue: (r: T) => (r as any).amikacin_resistance_phenotype,
      gateByColumnVisibility: true,
    },
    {
      id: 'gentamycin_resistance_phenotype',
      type: 'multiSelect' as const,
      defaultValue: new Set<string>(),
      getValue: (r: T) => (r as any).gentamycin_resistance_phenotype,
      gateByColumnVisibility: true,
    },
    {
      id: 'tobramycin_resistance_phenotype',
      type: 'multiSelect' as const,
      defaultValue: new Set<string>(),
      getValue: (r: T) => (r as any).tobramycin_resistance_phenotype,
      gateByColumnVisibility: true,
    },
    {
      id: 'ampicillin_sulbactam_resistance_phenotype',
      type: 'multiSelect' as const,
      defaultValue: new Set<string>(),
      getValue: (r: T) => (r as any).ampicillin_sulbactam_resistance_phenotype,
      gateByColumnVisibility: true,
    },
    {
      id: 'aztreonam_resistance_phenotype',
      type: 'multiSelect' as const,
      defaultValue: new Set<string>(),
      getValue: (r: T) => (r as any).aztreonam_resistance_phenotype,
      gateByColumnVisibility: true,
    },
    {
      id: 'ceftazidime_resistance_phenotype',
      type: 'multiSelect' as const,
      defaultValue: new Set<string>(),
      getValue: (r: T) => (r as any).ceftazidime_resistance_phenotype,
      gateByColumnVisibility: true,
    },
    {
      id: 'ceftriaxone_resistance_phenotype',
      type: 'multiSelect' as const,
      defaultValue: new Set<string>(),
      getValue: (r: T) => (r as any).ceftriaxone_resistance_phenotype,
      gateByColumnVisibility: true,
    },
    {
      id: 'cefepime_resistance_phenotype',
      type: 'multiSelect' as const,
      defaultValue: new Set<string>(),
      getValue: (r: T) => (r as any).cefepime_resistance_phenotype,
      gateByColumnVisibility: true,
    },
    {
      id: 'ceftazidime_avibactam_resistance_phenotype',
      type: 'multiSelect' as const,
      defaultValue: new Set<string>(),
      getValue: (r: T) => (r as any).ceftazidime_avibactam_resistance_phenotype,
      gateByColumnVisibility: true,
    },
    {
      id: 'ceftolozane_tazobactam_resistance_phenotype',
      type: 'multiSelect' as const,
      defaultValue: new Set<string>(),
      getValue: (r: T) => (r as any).ceftolozane_tazobactam_resistance_phenotype,
      gateByColumnVisibility: true,
    },
    {
      id: 'ertapenem_resistance_phenotype',
      type: 'multiSelect' as const,
      defaultValue: new Set<string>(),
      getValue: (r: T) => (r as any).ertapenem_resistance_phenotype,
      gateByColumnVisibility: true,
    },
    {
      id: 'imipenem_resistance_phenotype',
      type: 'multiSelect' as const,
      defaultValue: new Set<string>(),
      getValue: (r: T) => (r as any).imipenem_resistance_phenotype,
      gateByColumnVisibility: true,
    },
    {
      id: 'meropenem_resistance_phenotype',
      type: 'multiSelect' as const,
      defaultValue: new Set<string>(),
      getValue: (r: T) => (r as any).meropenem_resistance_phenotype,
      gateByColumnVisibility: true,
    },
    {
      id: 'ciprofloxacin_resistance_phenotype',
      type: 'multiSelect' as const,
      defaultValue: new Set<string>(),
      getValue: (r: T) => (r as any).ciprofloxacin_resistance_phenotype,
      gateByColumnVisibility: true,
    },
    {
      id: 'levofloxacin_resistance_phenotype',
      type: 'multiSelect' as const,
      defaultValue: new Set<string>(),
      getValue: (r: T) => (r as any).levofloxacin_resistance_phenotype,
      gateByColumnVisibility: true,
    },
    {
      id: 'piperacillin_tazobactam_resistance_phenotype',
      type: 'multiSelect' as const,
      defaultValue: new Set<string>(),
      getValue: (r: T) => (r as any).piperacillin_tazobactam_resistance_phenotype,
      gateByColumnVisibility: true,
    },
    {
      id: 'trimethoprim_sulfamethoxazole_resistance_phenotype',
      type: 'multiSelect' as const,
      defaultValue: new Set<string>(),
      getValue: (r: T) => (r as any).trimethoprim_sulfamethoxazole_resistance_phenotype,
      gateByColumnVisibility: true,
    },
    {
      id: 'tetracycline_resistance_phenotype',
      type: 'multiSelect' as const,
      defaultValue: new Set<string>(),
      getValue: (r: T) => (r as any).tetracycline_resistance_phenotype,
      gateByColumnVisibility: true,
    },
    {
      id: 'tigecycline_resistance_phenotype',
      type: 'multiSelect' as const,
      defaultValue: new Set<string>(),
      getValue: (r: T) => (r as any).tigecycline_resistance_phenotype,
      gateByColumnVisibility: true,
    },

    // Genomic Features
    {
      id: 'resistance_genes',
      type: 'multiSelect' as const,
      defaultValue: new Set<string>(),
      getValue: (r: T) => (r as any).resistance_genes,
      gateByColumnVisibility: true,
    },
    {
      id: 'virulence_factor_gene',
      type: 'multiSelect' as const,
      defaultValue: new Set<string>(),
      getValue: (r: T) => (r as any).virulence_factor_gene,
      gateByColumnVisibility: true,
    },
    {
      id: 'antimicrobial_resistant_plasmid_type',
      type: 'multiSelect' as const,
      defaultValue: new Set<string>(),
      getValue: (r: T) => (r as any).antimicrobial_resistant_plasmid_type,
      gateByColumnVisibility: true,
    },
  ]
}