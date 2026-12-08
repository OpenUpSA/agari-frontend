import { platformApi } from '@/utils/apiClient'
import type { PathogenType } from '@/components/custom/grid/pathogenColumns/types'

interface Pathogen {
  id: string
  name: string
  scientific_name: string
  description: string
}

let pathogensCache: Pathogen[] | null = null

export const pathogenService = {
  async getPathogens(): Promise<Pathogen[]> {
    if (pathogensCache) {
      return pathogensCache
    }

    try {
      const data = await platformApi.listPathogens()
      pathogensCache = Array.isArray(data) ? data : []
      return pathogensCache
    } catch (error) {
      return []
    }
  },

  getPathogenTypeFromId(pathogenId: string, pathogens: Pathogen[]): PathogenType | null {
    const pathogen = pathogens.find(p => p.id === pathogenId)
    if (!pathogen) {
      return null
    }
    
    const name = pathogen.name.toLowerCase().trim()
    const scientificName = pathogen.scientific_name?.toLowerCase().trim() || ''
    
    if (name.includes('covid') || name.includes('sars-cov-2') || name.includes('sars cov 2') || 
        scientificName.includes('sars-cov-2') || name === 'covid-19') {
      return 'sarscov2'
    }
    
    if (name.includes('cholera') || scientificName.includes('vibrio cholerae')) {
      return 'cholera'
    }
    
    if (name.includes('escherichia') || scientificName.includes('escherichia') ||
        name.includes('e. coli') || name.includes('ecoli')) {
      return 'ecoli'
    }
    
    if (name.includes('klebsiella') || scientificName.includes('klebsiella pneumoniae')) {
      return 'klebsiella'
    }
    
    if ((name.includes('malaria') && name.includes('human')) || 
        name.includes('plasmodium') || scientificName.includes('plasmodium')) {
      return 'malaria_human'
    }
    
    if ((name.includes('malaria') && (name.includes('vector') || name.includes('mosquito'))) ||
        name.includes('anopheles') || scientificName.includes('anopheles')) {
      return 'malaria_vector'
    }
    
    if (name.includes('mpox') || name.includes('monkeypox') || 
        scientificName.includes('monkeypox') || scientificName.includes('mpox')) {
      return 'mpox'
    }
    
    const nameToType: Record<string, PathogenType> = {
      'covid-19': 'sarscov2',
      'cholera': 'cholera', 
      'escherichia coli': 'ecoli',
      'klebsiella pneumoniae': 'klebsiella',
      'malaria human': 'malaria_human',
      'malaria vector': 'malaria_vector',
      'mpox': 'mpox',
    }
    
    const type = nameToType[name]
    
    if (!type) {
      console.log('No pathogen type mapping found for:', {
        id: pathogenId,
        name: pathogen.name,
        scientificName: pathogen.scientific_name
      })
      return null
    }
    
    return type
  }
}