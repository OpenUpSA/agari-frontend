import * as React from 'react'
import { 
  Hash, Cpu, TestTube2, ClipboardPlus, HeartPulse, ShieldCheck, Target, Microscope, 
  User, Building, MapPin, Users, Globe, Dna, GitBranch, CheckCircle, Shield,
  Bug, Syringe, FlaskConical, Activity, Stethoscope, Pill, Plane, Calendar,
  BarChart3, FileText, Zap, Beaker, Thermometer, Eye, Fingerprint, Webhook,
  Hexagon, BookOpen, Atom, Waves, TreePine, Droplets, Wind, Gauge, Timer, Layers,
  Network, Sparkles, Database, Archive, Clock, UserCheck, Crosshair, Compass
} from 'lucide-react'

export function getFilterIcon(columnId: string): React.ReactNode {
  // Fingerprint - Sample identification filters (unique identifiers)
  if (['specimen_collector_sample_id', 'isolate_id', 'biosample_accession', 'fasta_header_name', 
       'fasta_file_name', 'case_id', 'sequence_read_accession', 'assembly_accession', 
       'host_subject_id', 'study_id'].includes(columnId)) {
    return <Fingerprint className="h-4 w-4 text-green-800" />
  }
  
  if (['sample_collection_date', 'sequencing_date', 'symptom_onset_date'].includes(columnId)) {
    return null
  }
  
  // Globe - Country/geographic filters
  if (['geo_loc_name_country', 'host_residence_geo_loc_name_country', 
       'location_of_exposure_geo_loc_name_country'].includes(columnId)) {
    return <Globe className="h-4 w-4 text-green-800" />
  }
  
  // MapPin - State/Province location filters
  if (['geo_loc_name_state_province_territory'].includes(columnId)) {
    return <MapPin className="h-4 w-4 text-green-800" />
  }
  
  // FlaskConical - Laboratory/specimen collection filters  
  if (['anatomical_material', 'anatomical_part', 'body_product', 'environmental_material', 
       'environmental_site', 'collection_device', 'collection_method', 'specimen_processing',
       'specimen_source_material_category', 'biospecimen', 'sample_storage_conditions',
       'biomaterial_extracted', 'plasmids_identified', 'sample_collected_in_quarantine',
       'culture_collection', 'lab_host'].includes(columnId)) {
    return <FlaskConical className="h-4 w-4 text-green-800" />
  }
  
  // Cpu - Sequencing instrument filters
  if (['sequencing_instrument', 'other_sequencing_instrument'].includes(columnId)) {
    return <Cpu className="h-4 w-4 text-green-800" />
  }
  
  // Database - Reference genome/accession filters
  if (['reference_genome_accession'].includes(columnId)) {
    return <Database className="h-4 w-4 text-green-800" />
  }
  
  // Archive - Library preparation filters
  if (['library_preparation_kit'].includes(columnId)) {
    return <Archive className="h-4 w-4 text-green-800" />
  }
  
  // Sparkles - Bioinformatics protocol filters
  if (['bioinformatics_protocol'].includes(columnId)) {
    return <Sparkles className="h-4 w-4 text-green-800" />
  }
  
  // Dna - Genetic analysis/diagnostic filters
  if (['gene_name_1', 'gene_symbol_1', 'diagnostic_pcr_protocol_1', 'diagnostic_pcr_ct_value_1',
       'diagnostic_procedure_of_malaria', 'detection_of_parasite_procedure'].includes(columnId)) {
    return <Dna className="h-4 w-4 text-green-800" />
  }
  
  // GitBranch - Lineage/genetic classification filters
  if (['lineage_clade_name', 'serogroup', 'serotype', 'serovar', 'strain', 'isolate',
       'phenotype'].includes(columnId)) {
    return <GitBranch className="h-4 w-4 text-green-800" />
  }
  
  // Microscope - Diagnostic/virulence filters
  if (['virulence_factor_gene', 'species_identification_method'].includes(columnId)) {
    return <Microscope className="h-4 w-4 text-green-800" />
  }
  
  // Activity - Test result filters
  if (['test_result', 'rdt_test_result'].includes(columnId)) {
    return <Activity className="h-4 w-4 text-green-800" />
  }
  
  // User - Individual patient/subject filters
  if (['subject_sex', 'subject_disease_outcome', 'subject_exposure', 'host_sex', 
       'host_gender', 'host_health_outcome', 'host_complex'].includes(columnId)) {
    return <User className="h-4 w-4 text-green-800" />
  }
  
  // Users - Age-related filters
  if (['host_age', 'host_age_unit', 'host_age_bin', 'subject_age_unit'].includes(columnId)) {
    return <Users className="h-4 w-4 text-green-800" />
  }
  
  // Syringe - Vaccination status filters
  if (['vaccination_status', 'host_vaccination_status'].includes(columnId)) {
    return <Syringe className="h-4 w-4 text-green-800" />
  }
  
  // HeartPulse - Health/medical condition filters
  if (['pre_existing_conditions_and_risk_factors', 'host_health_state', 
       'host_health_status_details', 'complications', 'second_host_health_state'].includes(columnId)) {
    return <HeartPulse className="h-4 w-4 text-green-800" />
  }
  
  // UserCheck - Health outcome filters (separate from general health state)
  if (['host_health_outcome'].includes(columnId)) {
    return <UserCheck className="h-4 w-4 text-green-800" />
  }
  
  // Stethoscope - Signs & symptoms filters
  if (['signs_and_symptoms', 'symptom_onset_date'].includes(columnId)) {
    return <Stethoscope className="h-4 w-4 text-green-800" />
  }
  
  // ShieldCheck - Resistance/antimicrobial filters
  if (columnId.toLowerCase().includes('resistance') || 
      ['antimicrobial_resistance_phenotype', 'antimicrobial_agent', 'resistance_mechanism',
       'antimicrobial_phenotype', 'drug_resistance_type', 'resistance_genes', 
       'resistance_gene_name', 'antimalarials'].includes(columnId)) {
    return <ShieldCheck className="h-4 w-4 text-green-800" />
  }
  
  // Target - Purpose/research administration filters
  if (['purpose_of_sampling', 'purpose_of_sequencing', 'other_purpose_of_sequencing',
       'purpose_of_surveillance'].includes(columnId)) {
    return <Target className="h-4 w-4 text-green-800" />
  }
  
  // Building - Facility/organization filters
  if (['sequenced_by', 'sample_collected_by', 'collected_by'].includes(columnId)) {
    return <Building className="h-4 w-4 text-green-800" />
  }
  
  // Hexagon - Pathogen organism filters
  if (['organism', 'infectious_agent'].includes(columnId)) {
    return <Hexagon className="h-4 w-4 text-green-800" />
  }
  
  // BookOpen - Host scientific name filters (taxonomic classification)
  if (['host_scientific_name', 'second_host_scientific_name'].includes(columnId)) {
    return <BookOpen className="h-4 w-4 text-green-800" />
  }
  
  // Atom - Disease/pathology filters
  if (['host_disease'].includes(columnId)) {
    return <Atom className="h-4 w-4 text-green-800" />
  }
  
  // Bug - Vector-specific filters (mosquitoes, insects, etc.)
  if (['population', 'breeding_habitat', 'mosquito_density', 'man_biting_rate',
       'attribute_of_vector', 'second_vector_invasive_status', 'anopheles_developmental_stage'].includes(columnId)) {
    return <Bug className="h-4 w-4 text-green-800" />
  }
  
  // Waves - Insecticide/chemical treatment filters
  if (['insecticide_class', 'insecticide', 'insecticide_resistance_type', 
       'insecticide_resistance_mechanism'].includes(columnId)) {
    return <Waves className="h-4 w-4 text-green-800" />
  }
  
  // Pill - Drug/antimicrobial agent filters
  if (['antimalarials', 'antimicrobial_agent', 'antiviral_therapy', 'vaccine_name', 
       'vaccination_history', 'prior_Mpox_treatment_agent'].includes(columnId)) {
    return <Pill className="h-4 w-4 text-green-800" />
  }
  
  // Plane - Travel history filters
  if (['travel_history'].includes(columnId)) {
    return <Plane className="h-4 w-4 text-green-800" />
  }
  
  // Compass - Location of exposure filters
  if (['location_of_exposure_geo_loc_name_country'].includes(columnId)) {
    return <Compass className="h-4 w-4 text-green-800" />
  }
  
  // Calendar - Date-related filters (when no specific date icon is used)
  if (['sample_collection_date', 'sequencing_date'].includes(columnId)) {
    return <Calendar className="h-4 w-4 text-green-800" />
  }
  
  // BarChart3 - Quality metrics and measurement filters
  if (['breadth_of_coverage_value', 'depth_of_coverage_value', 'diagnostic_pcr_Ct_value_1',
       'diagnostic_pcr_ct_value_1'].includes(columnId)) {
    return <BarChart3 className="h-4 w-4 text-green-800" />
  }
  
  // FileText - PCR protocol filters
  if (['diagnostic_pcr_protocol_1'].includes(columnId)) {
    return <FileText className="h-4 w-4 text-green-800" />
  }
  
  // Layers - Sequencing protocol filters
  if (['sequencing_protocol_name'].includes(columnId)) {
    return <Layers className="h-4 w-4 text-green-800" />
  }
  
  // Crosshair - Assay and target-specific filters
  if (['assay_target_name_1'].includes(columnId)) {
    return <Crosshair className="h-4 w-4 text-green-800" />
  }
  
  // Network - Sequencing assay type filters (separate from general assay targets)
  if (['sequencing_assay_type'].includes(columnId)) {
    return <Network className="h-4 w-4 text-green-800" />
  }
  
  // Droplets - Dehosting method filters
  if (['dehosting_method'].includes(columnId)) {
    return <Droplets className="h-4 w-4 text-green-800" />
  }
  
  // Beaker - Other material/processing filters
  if (['other_anatomical_material', 'other_anatomical_part', 
       'other_body_product', 'other_environmental_material'].includes(columnId)) {
    return <Beaker className="h-4 w-4 text-green-800" />
  }
  
  // Thermometer - Sample storage condition filters
  if (['sample_storage_conditions'].includes(columnId)) {
    return <Thermometer className="h-4 w-4 text-green-800" />
  }
  
  // TreePine - Environmental site filters
  if (['environmental_site'].includes(columnId)) {
    return <TreePine className="h-4 w-4 text-green-800" />
  }
  
  // Eye - Surveillance and monitoring filters
  if (['purpose_of_surveillance'].includes(columnId)) {
    return <Eye className="h-4 w-4 text-green-800" />
  }
  
  // Webhook - Prior infection isolate filters
  if (['prior_Mpox_infection_isolate'].includes(columnId)) {
    return <Webhook className="h-4 w-4 text-green-800" />
  }
  
  // Clock - Prior treatment history filters
  if (['prior_antiviral_treatment_during_prior_Mpox_infection'].includes(columnId)) {
    return <Clock className="h-4 w-4 text-green-800" />
  }
  
  // Default fallback for unmapped filters
  return <Hash className="h-4 w-4 text-green-800" />
}

