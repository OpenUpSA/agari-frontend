import { arrangerApi } from '@/utils/apiClient';

export interface ArrangerCaseRow {
  id: string
  isolateId: string
  studyId: string
  collectionDate: string
  country: string
  lineageName: string
  subjectAge: string | number
}

const FIELD_MAPPING = {
  id: 'id',
  isolateId: 'analysis.isolate_id',
  studyId: 'study_id', 
  collectionDate: 'analysis.sample_collection_date',
  country: 'analysis.geo_loc_name_country',
  lineageName: 'analysis.lineage_name',
  subjectAge: 'analysis.host_age',
};

interface ArrangerQueryOptions {
  sqon?: Record<string, any> | null;
  page?: number;
  pageSize?: number;
  studyId?: string;
  analysisId?: string;
}

interface ArrangerResponse {
  columns: string[];
  rows: ArrangerCaseRow[];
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

      const requiredFields = Object.values(FIELD_MAPPING).filter(f => f !== '');
      const allFields = [...new Set([...columns, ...requiredFields])];
      
      return allFields;
    } catch (error) {
      console.error('Failed to fetch Arranger columns:', error);
      return Object.values(FIELD_MAPPING).filter(f => f !== '');
    }
  }

  async getCases(options: ArrangerQueryOptions = {}): Promise<ArrangerResponse> {
    const {
      sqon = null,
      page = 1,
      pageSize = 20,
      studyId,
      analysisId
    } = options;

    try {
      const columns = await this.getColumns();
      const selections = columns.map(col => this.pathToSelection(col)).join('\n');

      const filters: any[] = [];
      
      if (studyId) {
        filters.push({
          op: 'in',
          content: {
            field: 'study_id',
            value: [studyId]
          }
        });
      }
      
      if (analysisId) {
        filters.push({
          op: 'in',
          content: {
            field: 'analysis.analysis_id',
            value: [analysisId]
          }
        });
      }
      
      if (sqon) {
        filters.push(sqon);
      }
      
      let studyFilter = null;
      if (filters.length > 0) {
        studyFilter = {
          op: 'and',
          content: filters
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
                    isolate_id
                    sample_collection_date
                    geo_loc_name_country
                    lineage_name
                    host_age
                    host_disease
                    subject_sex
                    biospecimen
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

      const rows: ArrangerCaseRow[] = hits.edges.map((edge: any) => {
        const node = edge.node;

        const analysis = node.analysis || {};
        
        return {
          id: node.id || `${node.study_id}-${analysis.isolate_id}-${Date.now()}`,
          isolateId: analysis.isolate_id || 'Unknown',
          studyId: node.study_id || studyId || 'Unknown',
          collectionDate: analysis.sample_collection_date || '',
          country: analysis.geo_loc_name_country || 'Unknown',
          lineageName: analysis.lineage_name || 'Unknown',
          subjectAge: analysis.host_age || 0,
        } as ArrangerCaseRow;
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
          field: 'analysis.geo_loc_name_country',
          value: filters.countries
        }
      });
    }

    if (filters.lineages?.length) {
      content.push({
        op: 'in',
        content: {
          field: 'analysis.lineage_name',
          value: filters.lineages
        }
      });
    }

    if (filters.dateRange) {
      content.push({
        op: 'between',
        content: {
          field: 'analysis.sample_collection_date',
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
