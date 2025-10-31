import { folioApi } from '@/utils/apiClient'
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
      pathogensCache = await folioApi.listPathogens()
      return pathogensCache!
    } catch (error) {
      console.error('Failed to fetch pathogens:', error)
      return []
    }
  },

  getPathogenTypeFromId(pathogenId: string, pathogens: Pathogen[]): PathogenType {
    const pathogen = pathogens.find(p => p.id === pathogenId)
    if (!pathogen) return 'sarscov2'
    
    const nameToType: Record<string, PathogenType> = {
      'COVID-19': 'sarscov2',
      'Cholera': 'cholera', 
      'Klebsiella pneumoniae': 'klebsiella',
      'Malaria - Human': 'malaria_human',
      'Malaria - Vector': 'malaria_vector',
      'Mpox': 'mpox',
    }
    
    return nameToType[pathogen.name] || 'sarscov2'
  },

  clearCache() {
    pathogensCache = null
  }
}