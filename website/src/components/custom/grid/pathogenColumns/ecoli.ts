import type { ColumnDef } from '@/components/custom/grid/useDataGrid'
import type { FilterSpec } from '@/components/custom/grid/filters/registry'
import { c } from '@/components/custom/grid/utils'
import type { CommonCaseData } from './types'

export interface EcoliSpecificData {
  // Study / case linkage
  study_id: string
  case_id: string
  outbreak_id: string

  // Database identifiers
  sra_accession: string
  assembly_accession: string

  // Collection details
  specimen_source_material_category: string
  biospecimen: string
  other_biospecimen: string
  sample_receive_date: string
  finding_by_cause: string

  // Host information
  host_scientific_name: string
  other_host_scientific_name: string
  host_disease: string
  other_host_disease: string
  host_disease_outcome: string
  host_health_state: string
  host_sex: string
  host_age: number | string
  host_age_unit: string
  host_age_bin: string
  symptom_onset_date: string
  prior_antimicrobial_treatment: string
  infection_acquisition: string
  travel_history: string

  // Strain / lineage typing
  organism: string
  other_organism: string
  pathotype: string
  other_pathotype: string
  phylogroup: string
  serotype: string
  serotyping_method: string
  O_type: string
  H_type: string
  fimH_type: string
  stx_subtype: string
  lineage_name: string
  clonal_complex: string
  sequence_type: string
  sequence_typing_method: string
  hierarchical_cgmlst_cluster: string

  // Antimicrobial resistance & virulence
  antimicrobial_resistance_phenotype: string
  resistance_genes: string
  other_resistance_genes: string
  resistance_mutations: string
  other_resistance_mutations: string
  virulence_factor_genes: string
  antimicrobial_resistant_plasmid_type: string
  other_antimicrobial_resistant_plasmid_type: string

  // Assembly quality
  number_of_contigs: number | string
  assembly_genome_size: number | string
  n50: number | string
  '%_gc': string
  depth_of_coverage: number | string

  // Sequencing & bioinformatics
  sequenced_by: string
  sequencing_assay_type: string
  sequence_assembly_software_name: string
  sequence_assembly_software_version: string
  bioinformatics_protocol: string
  ast_method: string
  ast_breakpoint_standard: string
  ast_breakpoint_version: string

  // Per-drug AST phenotype columns (``{drug}_resistance_phenotype``)
  [drug: `${string}_resistance_phenotype`]: string
}

export type EcoliCaseRow = CommonCaseData & Partial<EcoliSpecificData>

/** Per-drug AST phenotype columns of ecoli.json — ``{drug}_resistance_phenotype``. */
const AMR_PHENOTYPE_DRUGS = [
  'ampicillin',
  'amoxicillin-clavulanic_acid',
  'amikacin',
  'azithromycin',
  'aztreonam',
  'cefepime',
  'cefotaxime',
  'cefoxitin',
  'ceftriaxone',
  'cefuroxime',
  'ceftazidime',
  'ceftazidime-avibactam',
  'ceftolozane-tazobactam',
  'chloramphenicol',
  'ciprofloxacin',
  'colistin',
  'ertapenem',
  'fosfomycin',
  'gentamicin',
  'imipenem',
  'levofloxacin',
  'meropenem',
  'nalidixic_acid',
  'nitrofurantoin',
  'piperacillin-tazobactam',
  'tetracycline',
  'tigecycline',
  'tobramycin',
  'trimethoprim-sulfamethoxazole',
] as const

const drugLabel = (drug: string): string => {
  const name = drug.replace(/-/g, ' ')
  return name.charAt(0).toUpperCase() + name.slice(1)
}

export function getEcoliSpecificColumns(): ColumnDef<EcoliCaseRow>[] {
  return [
    // Study / case linkage
    c.text<EcoliCaseRow>('study_id', 'Study ID', { showByDefault: true, group: 'Sample Identification' }),
    c.text<EcoliCaseRow>('case_id', 'Case ID', { showByDefault: false, group: 'Sample Identification' }),
    c.text<EcoliCaseRow>('outbreak_id', 'Outbreak ID', { showByDefault: false, group: 'Sample Identification' }),
    c.text<EcoliCaseRow>('sra_accession', 'SRA Accession', { showByDefault: false, group: 'Sample Identification' }),
    c.text<EcoliCaseRow>('assembly_accession', 'Assembly Accession', { showByDefault: false, group: 'Sample Identification' }),

    // Collection details
    c.text<EcoliCaseRow>('specimen_source_material_category', 'Specimen Source', { showByDefault: false, group: 'Collection Details' }),
    c.text<EcoliCaseRow>('biospecimen', 'Biospecimen', { showByDefault: false, group: 'Collection Details' }),
    c.text<EcoliCaseRow>('other_biospecimen', 'Other Biospecimen', { showByDefault: false, group: 'Collection Details' }),
    c.date<EcoliCaseRow>('sample_receive_date', 'Received Date', { showByDefault: false, group: 'Collection Details' }),
    c.text<EcoliCaseRow>('finding_by_cause', 'Finding by Cause', { showByDefault: false, group: 'Collection Details' }),

    // Host information
    c.text<EcoliCaseRow>('host_scientific_name', 'Scientific Name', { showByDefault: false, group: 'Host Information' }),
    c.text<EcoliCaseRow>('other_host_scientific_name', 'Other Scientific Name', { showByDefault: false, group: 'Host Information' }),
    c.text<EcoliCaseRow>('host_disease', 'Disease', { showByDefault: false, group: 'Host Information' }),
    c.text<EcoliCaseRow>('other_host_disease', 'Other Disease', { showByDefault: false, group: 'Host Information' }),
    c.text<EcoliCaseRow>('host_disease_outcome', 'Disease Outcome', { showByDefault: false, group: 'Host Information' }),
    c.text<EcoliCaseRow>('host_health_state', 'Health State', { showByDefault: false, group: 'Host Information' }),
    c.text<EcoliCaseRow>('host_sex', 'Sex', { showByDefault: false, group: 'Host Information' }),
    c.number<EcoliCaseRow>('host_age', 'Age', { showByDefault: false, group: 'Host Information' }),
    c.text<EcoliCaseRow>('host_age_unit', 'Age Unit', { showByDefault: false, group: 'Host Information' }),
    c.text<EcoliCaseRow>('host_age_bin', 'Age Bin', { showByDefault: false, group: 'Host Information' }),
    c.date<EcoliCaseRow>('symptom_onset_date', 'Symptom Onset', { showByDefault: false, group: 'Host Information' }),
    c.text<EcoliCaseRow>('prior_antimicrobial_treatment', 'Prior AM Treatment', { showByDefault: false, group: 'Host Information' }),
    c.text<EcoliCaseRow>('infection_acquisition', 'Infection Acquisition', { showByDefault: false, group: 'Host Information' }),
    c.text<EcoliCaseRow>('travel_history', 'Travel History', { showByDefault: false, group: 'Exposure Information' }),

    // Strain / lineage typing
    c.text<EcoliCaseRow>('organism', 'Organism', { showByDefault: true, group: 'Pathogen Information' }),
    c.text<EcoliCaseRow>('other_organism', 'Other Organism', { showByDefault: false, group: 'Pathogen Information' }),
    c.text<EcoliCaseRow>('lineage_name', 'Lineage', { showByDefault: true, group: 'Pathogen Typing' }),
    c.text<EcoliCaseRow>('phylogroup', 'Phylogroup', { showByDefault: false, group: 'Pathogen Typing' }),
    c.text<EcoliCaseRow>('serotype', 'Serotype', { showByDefault: true, group: 'Pathogen Typing' }),
    c.text<EcoliCaseRow>('O_type', 'O-type', { showByDefault: true, group: 'Pathogen Typing' }),
    c.text<EcoliCaseRow>('H_type', 'H-type', { showByDefault: false, group: 'Pathogen Typing' }),
    c.text<EcoliCaseRow>('serotyping_method', 'Serotyping Method', { showByDefault: false, group: 'Pathogen Typing' }),
    c.text<EcoliCaseRow>('pathotype', 'Pathotype', { showByDefault: false, group: 'Pathogen Typing' }),
    c.text<EcoliCaseRow>('other_pathotype', 'Other Pathotype', { showByDefault: false, group: 'Pathogen Typing' }),
    c.text<EcoliCaseRow>('fimH_type', 'FimH Type', { showByDefault: false, group: 'Pathogen Typing' }),
    c.text<EcoliCaseRow>('stx_subtype', 'Stx Subtype', { showByDefault: false, group: 'Pathogen Typing' }),
    c.text<EcoliCaseRow>('sequence_type', 'Sequence Type', { showByDefault: true, group: 'Molecular Typing' }),
    c.text<EcoliCaseRow>('sequence_typing_method', 'Typing Method', { showByDefault: false, group: 'Molecular Typing' }),
    c.text<EcoliCaseRow>('clonal_complex', 'Clonal Complex', { showByDefault: false, group: 'Molecular Typing' }),
    c.text<EcoliCaseRow>('hierarchical_cgmlst_cluster', 'cgMLST Cluster', { showByDefault: false, group: 'Molecular Typing' }),

    // Antimicrobial resistance & virulence
    c.text<EcoliCaseRow>('antimicrobial_resistance_phenotype', 'AMR Phenotype', { showByDefault: false, group: 'Antimicrobial Resistance' }),
    c.text<EcoliCaseRow>('resistance_genes', 'Resistance Genes', { showByDefault: false, group: 'Antimicrobial Resistance' }),
    c.text<EcoliCaseRow>('other_resistance_genes', 'Other Resistance Genes', { showByDefault: false, group: 'Antimicrobial Resistance' }),
    c.text<EcoliCaseRow>('resistance_mutations', 'Resistance Mutations', { showByDefault: false, group: 'Antimicrobial Resistance' }),
    c.text<EcoliCaseRow>('other_resistance_mutations', 'Other Resistance Mutations', { showByDefault: false, group: 'Antimicrobial Resistance' }),
    c.text<EcoliCaseRow>('antimicrobial_resistant_plasmid_type', 'Resistant Plasmid Type', { showByDefault: false, group: 'Antimicrobial Resistance' }),
    c.text<EcoliCaseRow>('other_antimicrobial_resistant_plasmid_type', 'Other Plasmid Type', { showByDefault: false, group: 'Antimicrobial Resistance' }),
    c.text<EcoliCaseRow>('virulence_factor_genes', 'Virulence Factor Genes', { showByDefault: false, group: 'Pathogen Information' }),
    ...AMR_PHENOTYPE_DRUGS.map((drug) =>
      c.text<EcoliCaseRow>(`${drug}_resistance_phenotype`, `${drugLabel(drug)} Phenotype`, {
        showByDefault: false,
        group: 'Antimicrobial Resistance',
      })
    ),

    // Assembly quality
    c.number<EcoliCaseRow>('number_of_contigs', 'Contigs', { showByDefault: false, group: 'Sequencing Quality' }),
    c.number<EcoliCaseRow>('assembly_genome_size', 'Genome Size', { showByDefault: false, group: 'Sequencing Quality' }),
    c.number<EcoliCaseRow>('n50', 'N50 Value', { showByDefault: false, group: 'Sequencing Quality' }),
    c.text<EcoliCaseRow>('%_gc', '% GC', { showByDefault: false, group: 'Sequencing Quality' }),
    c.number<EcoliCaseRow>('depth_of_coverage', 'Depth of Coverage', { showByDefault: false, group: 'Sequencing Quality' }),

    // Sequencing & bioinformatics
    c.text<EcoliCaseRow>('sequenced_by', 'Sequenced By', { showByDefault: false, group: 'Sequencing Information' }),
    c.text<EcoliCaseRow>('sequencing_assay_type', 'Assay Type', { showByDefault: false, group: 'Sequencing Information' }),
    c.text<EcoliCaseRow>('sequence_assembly_software_name', 'Assembly Software', { showByDefault: false, group: 'Sequencing Information' }),
    c.text<EcoliCaseRow>('sequence_assembly_software_version', 'Assembly Software Version', { showByDefault: false, group: 'Sequencing Information' }),
    c.text<EcoliCaseRow>('bioinformatics_protocol', 'Bioinformatics Protocol', { showByDefault: false, group: 'Sequencing Information' }),

    // AST method metadata
    c.text<EcoliCaseRow>('ast_method', 'AST Method', { showByDefault: false, group: 'Diagnostic Testing' }),
    c.text<EcoliCaseRow>('ast_breakpoint_standard', 'AST Breakpoint Standard', { showByDefault: false, group: 'Diagnostic Testing' }),
    c.text<EcoliCaseRow>('ast_breakpoint_version', 'AST Breakpoint Version', { showByDefault: false, group: 'Diagnostic Testing' }),
  ]
}

function multiSelect<T extends EcoliCaseRow>(id: string, gateByColumnVisibility = true): FilterSpec<T, any> {
  return {
    id,
    type: 'multiSelect' as const,
    defaultValue: new Set<string>(),
    getValue: (r: T) => (r as any)[id],
    gateByColumnVisibility,
  }
}

export function getEcoliSpecificFilters<T extends EcoliCaseRow>(): FilterSpec<T, any>[] {
  const filters: FilterSpec<T, any>[] = [
    {
      id: 'study_id',
      type: 'text' as const,
      defaultValue: '',
      getValue: (r: T) => (r as any).study_id,
      gateByColumnVisibility: false,
    },
    {
      id: 'case_id',
      type: 'text' as const,
      defaultValue: '',
      getValue: (r: T) => (r as any).case_id,
      gateByColumnVisibility: false,
    },
    multiSelect<T>('organism'),
    multiSelect<T>('specimen_source_material_category'),
    multiSelect<T>('biospecimen'),
    multiSelect<T>('host_scientific_name'),
    multiSelect<T>('host_disease'),
    multiSelect<T>('host_sex'),
    multiSelect<T>('lineage_name'),
    multiSelect<T>('phylogroup'),
    multiSelect<T>('serotype'),
    multiSelect<T>('O_type'),
    multiSelect<T>('H_type'),
    multiSelect<T>('pathotype'),
    multiSelect<T>('fimH_type'),
    multiSelect<T>('stx_subtype'),
    multiSelect<T>('sequence_type'),
    multiSelect<T>('sequence_typing_method'),
    multiSelect<T>('clonal_complex'),
    multiSelect<T>('hierarchical_cgmlst_cluster'),
    multiSelect<T>('antimicrobial_resistance_phenotype'),
    multiSelect<T>('resistance_genes'),
    multiSelect<T>('resistance_mutations'),
    multiSelect<T>('virulence_factor_genes'),
    ...AMR_PHENOTYPE_DRUGS.map((drug) => multiSelect<T>(`${drug}_resistance_phenotype`)),
  ]
  return filters
}
