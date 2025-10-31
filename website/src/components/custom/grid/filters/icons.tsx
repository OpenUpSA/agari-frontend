import * as React from 'react'
import { Hash, Cpu, TestTube2, ClipboardPlus, HeartPulse, ShieldCheck, Target, Microscope, User, Building, MapPin, Users } from 'lucide-react'


export function getFilterIcon(columnId: string): React.ReactNode {
  // Hash - ID-based text filters
  if (['isolate_id', 'sample_id', 'study_id'].includes(columnId)) {
    return <Hash className="h-4 w-4 text-gray-400" />
  }
  
  // Cpu - Sequencing Instrument, Assembly Software, Reference Genome
  if (['sequencing_instrument', 'assembly_software', 'reference_genome'].includes(columnId)) {
    return <Cpu className="h-4 w-4 text-gray-400" />
  }
  
  // TestTube2 - Collection Device, PCR Toxigenicity, Specimen/Sample related, Biospecimen, Plasmids
  if (['collection_device', 'pcr_toxigenicity', 'biospecimen_type', 'specimen_category', 'specimen_source_material_category', 'sample_received', 'plasmids_identified', 'biospecimen', 'antimicrobial_resistant_plasmid_type'].includes(columnId)) {
    return <TestTube2 className="h-4 w-4 text-gray-400" />
  }
  
  // ClipboardPlus - Signs & Symptoms
  if (columnId === 'signs_and_symptoms') {
    return <ClipboardPlus className="h-4 w-4 text-gray-400" />
  }
  
  // HeartPulse - Pre-existing Conditions
  if (columnId === 'pre_existing_conditions') {
    return <HeartPulse className="h-4 w-4 text-gray-400" />
  }
  
  // Users - Subject Age, Host Age 
  if (['subject_age', 'subject_age_at_time_of_specimen_collection', 'host_age'].includes(columnId)) {
    return <Users className="h-4 w-4 text-gray-400" />
  }
  
  // ShieldCheck - Resistance Genes and all antimicrobial resistance fields
  if (columnId.toLowerCase().includes('resistance') || 
      ['ampicillin', 'azithromycin', 'chloramphenicol', 'ciprofloxacin', 'tmp_smx',
       'amikacin', 'gentamycin', 'tobramycin', 'aztreonam', 'ceftazidime', 'ceftriaxone',
       'cefepime', 'ertapenem', 'imipenem', 'meropenem', 'levofloxacin', 'tetracycline',
       'tigecycline'].includes(columnId)) {
    return <ShieldCheck className="h-4 w-4 text-gray-400" />
  }
  
  // Target - Purpose of Sampling, Sampling Purpose, Sequencing Purpose
  if (['purpose_of_sampling', 'sampling_purpose', 'purpose_of_sequencing'].includes(columnId)) {
    return <Target className="h-4 w-4 text-gray-400" />
  }
  
  // Microscope - Diagnostic Technique, Virulence Genes
  if (['diagnostic_technique', 'virulence_factor_gene'].includes(columnId)) {
    return <Microscope className="h-4 w-4 text-gray-400" />
  }
  
  // User - Subject Disease Outcome, Subject Sex, Age Unit
  if (['subject_disease_outcome', 'subject_sex', 'subject_age_unit'].includes(columnId)) {
    return <User className="h-4 w-4 text-gray-400" />
  }
  
  // HeartPulse - Vaccination Status
  if (['vaccination_status'].includes(columnId)) {
    return <HeartPulse className="h-4 w-4 text-gray-400" />
  }
  
  // Building - Health Reporting Facility
  if (columnId === 'health_reporting_facility') {
    return <Building className="h-4 w-4 text-gray-400" />
  }
  
  // MapPin - Location-based (State/Province, City)
  if (['geo_loc_name_state_province_territory', 'geo_loc_name_city'].includes(columnId)) {
    return <MapPin className="h-4 w-4 text-gray-400" />
  }
  
  // Default fallback for other text filters
  return <Hash className="h-4 w-4 text-gray-400" />
}