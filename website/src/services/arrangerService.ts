import { arrangerApi } from '@/utils/apiClient';
import type { CaseRow } from '@/components/custom/project/ProjectCasesPanel';

const FIELD_MAPPING = {
  id: 'id',
  isolateId: 'analysis.sample_collection.isolate',
  studyId: 'study_id', 
  collectionDate: 'analysis.sample_collection.sample_collection_date',
  country: 'analysis.sample_collection.geo_loc_country',
  lineageName: 'analysis.lineage_analysis.lineage_name',
  subjectAge: '',
};

interface ArrangerQueryOptions {
  sqon?: Record<string, any> | null;
  page?: number;
  pageSize?: number;
  studyId?: string;
}

interface ArrangerResponse {
  columns: string[];
  rows: CaseRow[];
  total: number;
}

class ArrangerService {
  private pathToSelection(path: string): string {
    const normalizedPath = path.replace(/\./g, '__');
    const parts = normalizedPath.split('__');
    let selection = parts[parts.length - 1];
    
    for (let i = parts.length - 2; i >= 0; i--) {
      selection = `${parts[i]} { ${selection} }`;
    }
    
    return selection;
  }

  async getColumns(): Promise<string[]> {
    const query = `
      query ArrangerConfigs {
        file { 
          configs {
            table { 
              columns { 
                fieldName 
                show 
              } 
            }
          }
        }
      }
    `;

    try {
      const data = await arrangerApi.query('Arranger-ConfigsQuery', query);
      const columns = data.file.configs.table.columns
        .filter((c: any) => c.show)
        .map((c: any) => c.fieldName)
        .filter((c: string) => 
          c !== 'donors.specimens.submitter_specimen_id' && 
          c !== 'analysis.experiment.purpose_of_sequencing'
        );

      const requiredFields = Object.values(FIELD_MAPPING);
      const allFields = [...new Set([...columns, ...requiredFields])];
      
      return allFields;
    } catch (error) {
      console.error('Failed to fetch Arranger columns:', error);
      return Object.values(FIELD_MAPPING);
    }
  }

  async getCases(options: ArrangerQueryOptions = {}): Promise<ArrangerResponse> {
    const {
      sqon = null,
      page = 1,
      pageSize = 20,
      studyId
    } = options;

    try {
      const columns = await this.getColumns();
      const selections = columns.map(col => this.pathToSelection(col)).join('\n');

      let studyFilter = sqon;
      if (studyId && !sqon) {
        studyFilter = {
          op: 'and',
          content: [{
            op: 'in',
            content: {
              field: 'study_id',
              value: [studyId]
            }
          }]
        };
      } else if (studyId && sqon) {
        studyFilter = {
          op: 'and',
          content: [
            sqon,
            {
              op: 'in',
              content: {
                field: 'study_id',
                value: [studyId]
              }
            }
          ]
        };
      }

      const query = `
        query tableData($sqon: JSON, $first: Int, $offset: Int, $sort: [Sort]) {
          file {
            hits(first: $first, offset: $offset, filters: $sqon, sort: $sort) {
              total
              edges { 
                node {
                  id
                  study_id
                  data_type
                  file_type
                  analysis {
                    analysis_id
                    analysis_type
                    lineage_analysis {
                      lineage_name
                    }
                    sample_collection {
                      isolate
                      sample_collection_date
                      geo_loc_country
                      fasta_header_name
                    }
                  }
                }
              }
            }
          }
        }
      `;

      const variables = {
        sqon: studyFilter,
        first: pageSize,
        offset: (page - 1) * pageSize,
        sort: [{ fieldName: 'analysis.analysis_id', order: 'asc' }],
      };

      const data = await arrangerApi.query('Arranger-Table', query, variables);
      const hits = data.file.hits;

      const rows: CaseRow[] = hits.edges.map((edge: any) => {
        const node = edge.node;

        const analysis = node.analysis || {};
        const lineageAnalysis = analysis.lineage_analysis || {};
        const sampleCollection = analysis.sample_collection || {};
        
        return {
          id: node.id || `${node.study_id}-${sampleCollection.isolate}-${Date.now()}`,
          isolateId: sampleCollection.isolate || 'Unknown',
          studyId: node.study_id || studyId || 'Unknown',
          collectionDate: sampleCollection.sample_collection_date || '',
          country: sampleCollection.geo_loc_country || 'Unknown',
          lineageName: lineageAnalysis.lineage_name || 'Unknown',
          subjectAge: 0,
        } as CaseRow;
      });

      return {
        columns,
        rows,
        total: hits.total,
      };

    } catch (error) {
      console.error('Failed to fetch cases from Arranger:', error);
      throw new Error(`Failed to fetch cases: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  buildFilter(filters: {
    studyIds?: string[];
    countries?: string[];
    lineages?: string[];
    dateRange?: { start: string; end: string };
  }): Record<string, any> | null {
    const content: any[] = [];

    if (filters.studyIds?.length) {
      content.push({
        op: 'in',
        content: {
          field: 'study_id',
          value: filters.studyIds
        }
      });
    }

    if (filters.countries?.length) {
      content.push({
        op: 'in',
        content: {
          field: 'analysis.sample_collection.geo_loc_country',
          value: filters.countries
        }
      });
    }

    if (filters.lineages?.length) {
      content.push({
        op: 'in',
        content: {
          field: 'analysis.lineage_analysis.lineage_name',
          value: filters.lineages
        }
      });
    }

    if (filters.dateRange) {
      content.push({
        op: 'between',
        content: {
          field: 'analysis.sample_collection.sample_collection_date',
          value: [filters.dateRange.start, filters.dateRange.end]
        }
      });
    }

    return content.length > 0 ? {
      op: 'and',
      content
    } : null;
  }
}

export const arrangerService = new ArrangerService();