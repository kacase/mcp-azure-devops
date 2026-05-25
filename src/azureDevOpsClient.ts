import fetch from 'isomorphic-fetch';

export interface WorkItem {
  id: number;
  rev: number;
  fields: {
    'System.Id': number;
    'System.Title': string;
    'System.WorkItemType': string;
    'System.State': string;
    'System.AssignedTo'?: {
      displayName: string;
      uniqueName: string;
    };
    'System.CreatedBy': {
      displayName: string;
      uniqueName: string;
    };
    'System.CreatedDate': string;
    'System.ChangedDate': string;
    'System.Description'?: string;
    'Microsoft.VSTS.Common.Priority'?: number;
    'Microsoft.VSTS.Common.Severity'?: string;
    'System.Tags'?: string;
    'System.AreaPath': string;
    'System.IterationPath': string;
    [key: string]: unknown;
  };
  _links: {
    self: { href: string };
    workItemUpdates: { href: string };
    workItemRevisions: { href: string };
    workItemComments: { href: string };
    html: { href: string };
    workItemType: { href: string };
    fields: { href: string };
  };
  url: string;
}

export interface WorkItemsQueryResult {
  queryType: string;
  queryResultType: string;
  asOf: string;
  columns: Array<{
    referenceName: string;
    name: string;
    url: string;
  }>;
  sortColumns: Array<{
    field: {
      referenceName: string;
      name: string;
      url: string;
    };
    descending: boolean;
  }>;
  workItems: Array<{
    id: number;
    url: string;
  }>;
}

export interface Project {
  id: string;
  name: string;
  description?: string;
  url: string;
  state: string;
  revision: number;
  visibility: string;
  lastUpdateTime: string;
}

export interface Team {
  id: string;
  name: string;
  url: string;
  description?: string;
  identityUrl: string;
  projectName: string;
  projectId: string;
}

export interface WorkItemType {
  name: string;
  referenceName: string;
  description: string;
  color: string;
  icon: {
    id: string;
    url: string;
  };
  isDisabled: boolean;
  xmlForm: string;
  fields: Array<{
    defaultValue: unknown;
    alwaysRequired: boolean;
    dependentFields: Array<{
      referenceName: string;
      name: string;
      url: string;
    }>;
    referenceName: string;
    name: string;
    url: string;
  }>;
  fieldInstances: Array<{
    defaultValue: unknown;
    alwaysRequired: boolean;
    helpText: string;
    hideWhenEmpty: boolean;
    isIdentity: boolean;
    isPicklist: boolean;
    isPicklistSuggested: boolean;
    isQueryable: boolean;
    name: string;
    picklistId?: string;
    readOnly: boolean;
    referenceName: string;
    supportedOperations: Array<{
      referenceName: string;
      name: string;
    }>;
    type: string;
    usage: string;
    url: string;
  }>;
  transitions: Record<string, Array<{
    to: string;
    actions?: string[];
  }>>;
  states: Array<{
    name: string;
    color: string;
    category: string;
  }>;
}

export interface Board {
  id: string;
  name: string;
  url: string;
}

export interface Iteration {
  id: string;
  name: string;
  path: string;
  attributes: {
    startDate: string;
    finishDate: string;
    timeFrame: string;
  };
  url: string;
}

export interface TaskboardWorkItem {
  workItemId: number;
  column: string;
  columnId: string;
  state: string;
}

export interface BoardColumn {
  id: string;
  name: string;
  itemLimit: number;
  stateMappings: Record<string, string>;
  columnType: string;
  isSplit: boolean;
  description: string;
}

export interface WorkItemSearchParams {
  wiql?: string;
  ids?: number[];
  fields?: string[];
  asOf?: string;
  expand?: 'None' | 'Relations' | 'Fields' | 'Links' | 'All';
  workItemType?: string;
  state?: string;
  assignedTo?: string;
  createdBy?: string;
  title?: string;
  tags?: string;
  areaPath?: string;
  iterationPath?: string;
  priority?: number;
  severity?: string;
  limit?: number;
  board?: string;
  team?: string;
}

export class AzureDevOpsClient {
  private readonly baseUrl: string;
  private readonly organization: string;
  private readonly project: string;
  private readonly personalAccessToken: string;
  private readonly defaultBoard?: string;

  constructor() {
    this.organization = process.env.AZURE_DEVOPS_ORGANIZATION || 'lhg-ddl';
    this.project = process.env.AZURE_DEVOPS_PROJECT || 'SWISSCAT';
    this.personalAccessToken = process.env.AZURE_DEVOPS_PAT || '';
    this.defaultBoard = process.env.AZURE_DEVOPS_DEFAULT_BOARD;
    
    if (!this.personalAccessToken) {
      throw new Error('AZURE_DEVOPS_PAT environment variable is required');
    }
    
    this.baseUrl = `https://dev.azure.com/${this.organization}`;
  }

  private getAuthHeader(): string {
    return 'Basic ' + Buffer.from(':' + this.personalAccessToken).toString('base64');
  }

  private async request(endpoint: string, params?: Record<string, unknown>): Promise<unknown> {
    const url = new URL(`${this.baseUrl}${endpoint}`);
    
    if (params) {
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined && value !== null) {
          if (Array.isArray(value)) {
            url.searchParams.append(key, value.join(','));
          } else {
            url.searchParams.append(key, String(value));
          }
        }
      });
    }

    const headers: Record<string, string> = {
      'Accept': 'application/json',
      'Authorization': this.getAuthHeader(),
    };

    const response = await fetch(url.toString(), {
      method: 'GET',
      headers,
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Azure DevOps API error: ${response.status} ${response.statusText} - ${errorText}`);
    }

    return response.json();
  }

  async getProjects(): Promise<Project[]> {
    const response = await this.request('/_apis/projects', { 'api-version': '7.1-preview.4' }) as { value?: Project[] };
    return response.value || [];
  }

  async getProject(): Promise<Project> {
    const response = await this.request(`/_apis/projects/${this.project}`, { 'api-version': '7.1-preview.4' }) as Project;
    return response;
  }

  async getTeams(): Promise<Team[]> {
    const response = await this.request(`/_apis/projects/${this.project}/teams`, { 'api-version': '7.1-preview.3' }) as { value?: Team[] };
    return response.value || [];
  }

  async getWorkItemTypes(): Promise<WorkItemType[]> {
    const response = await this.request(`/${this.project}/_apis/wit/workitemtypes`, { 'api-version': '7.1-preview.2' }) as { value?: WorkItemType[] };
    return response.value || [];
  }

  async queryWorkItems(wiql: string): Promise<WorkItemsQueryResult> {
    const url = `${this.baseUrl}/${this.project}/_apis/wit/wiql`;
    
    const headers: Record<string, string> = {
      'Accept': 'application/json',
      'Content-Type': 'application/json',
      'Authorization': this.getAuthHeader(),
    };

    const response = await fetch(`${url}?api-version=7.1-preview.2`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ query: wiql }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Azure DevOps API error: ${response.status} ${response.statusText} - ${errorText}`);
    }

    return response.json();
  }

  async getWorkItems(ids: number[], fields?: string[], expand?: string): Promise<WorkItem[]> {
    if (ids.length === 0) return [];
    
    const params: Record<string, unknown> = {
      'api-version': '7.1-preview.3',
      'ids': ids.join(',')
    };
    
    if (fields && fields.length > 0) {
      params.fields = fields.join(',');
    }
    
    if (expand) {
      params['$expand'] = expand;
    }

    const response = await this.request(`/${this.project}/_apis/wit/workitems`, params) as { value?: WorkItem[] };
    return response.value || [];
  }

  async getWorkItem(id: number, fields?: string[], expand?: string): Promise<WorkItem> {
    const params: Record<string, unknown> = {
      'api-version': '7.1-preview.3'
    };
    
    if (fields && fields.length > 0) {
      params.fields = fields.join(',');
    }
    
    if (expand) {
      params['$expand'] = expand;
    }

    const response = await this.request(`/${this.project}/_apis/wit/workitems/${id}`, params) as WorkItem;
    return response;
  }

  async getBoards(teamId?: string): Promise<Board[]> {
    let team = teamId;
    
    // If no team specified, try to get the default team for the project
    if (!team) {
      try {
        const teams = await this.getTeams();
        // Find the default team (usually matches project name) or use the first team
        const defaultTeam = teams.find(t => t.name === this.project || t.name.toLowerCase().includes('team'));
        team = defaultTeam ? defaultTeam.name : (teams.length > 0 ? teams[0].name : this.project);
      } catch {
        team = this.project; // Fallback to project name
      }
    }
    
    const response = await this.request(`/${this.project}/${team}/_apis/work/boards`, { 'api-version': '7.1' }) as { value?: Board[] };
    return response.value || [];
  }

  async getIterations(teamId?: string): Promise<Iteration[]> {
    let team = teamId;
    
    // If no team specified, try to get the default team for the project
    if (!team) {
      try {
        const teams = await this.getTeams();
        const defaultTeam = teams.find(t => t.name === this.project || t.name.toLowerCase().includes('team'));
        team = defaultTeam ? defaultTeam.name : (teams.length > 0 ? teams[0].name : this.project);
      } catch {
        team = this.project;
      }
    }
    
    const response = await this.request(`/${this.project}/${team}/_apis/work/teamsettings/iterations`, { 'api-version': '7.1' }) as { value?: Iteration[] };
    return response.value || [];
  }

  async getCurrentIteration(teamId?: string): Promise<Iteration | undefined> {
    const iterations = await this.getIterations(teamId);
    const now = new Date();
    
    return iterations.find(iteration => {
      const startDate = new Date(iteration.attributes.startDate);
      const finishDate = new Date(iteration.attributes.finishDate);
      return now >= startDate && now <= finishDate;
    }) || iterations.find(iteration => iteration.attributes.timeFrame === 'current') || iterations[0];
  }

  async getBoardColumns(boardId: string, teamId?: string): Promise<BoardColumn[]> {
    const team = teamId || this.project;
    const response = await this.request(`/${this.project}/${team}/_apis/work/boards/${boardId}/columns`, { 'api-version': '7.1-preview.1' }) as { value?: BoardColumn[] };
    return response.value || [];
  }

  async getBoardWorkItems(boardId: string, teamId: string, iterationId?: string): Promise<number[]> {
    try {
      // First, try to get taskboard work items if we have an iteration
      const iteration = iterationId ? 
        { id: iterationId } : 
        await this.getCurrentIteration(teamId);
      
      if (iteration) {
        try {
          const response = await this.request(`/${this.project}/${teamId}/_apis/work/taskboardworkitems/${iteration.id}`, { 
            'api-version': '7.1' 
          }) as { value?: TaskboardWorkItem[] };
          
          if (response.value && response.value.length > 0) {
            return response.value.map(item => item.workItemId);
          }
        } catch (iterationError) {
          // If iteration-specific query fails, fall back to WIQL approach
          console.warn(`Taskboard API failed for iteration ${iteration.id}: ${iterationError}`);
        }
      }
      
      // Fallback: Use WIQL to query work items for the team's area path
      let wiql = `SELECT [System.Id] FROM WorkItems WHERE [System.TeamProject] = @project AND [System.State] <> 'Closed' AND [System.State] <> 'Removed'`;
      
      // Try to filter by area path if we have a specific team
      if (teamId && teamId !== this.project) {
        wiql += ` AND [System.AreaPath] UNDER '${this.project}\\${teamId}'`;
      }
      
      wiql += ` ORDER BY [System.ChangedDate] DESC`;
      
      const queryResult = await this.queryWorkItems(wiql);
      let workItemIds = queryResult.workItems.map(wi => wi.id);
      
      // If no results with area path, try without area path filtering
      if (workItemIds.length === 0 && teamId && teamId !== this.project) {
        const fallbackWiql = `SELECT [System.Id] FROM WorkItems WHERE [System.TeamProject] = @project AND [System.State] <> 'Closed' AND [System.State] <> 'Removed' ORDER BY [System.ChangedDate] DESC`;
        const fallbackResult = await this.queryWorkItems(fallbackWiql);
        workItemIds = fallbackResult.workItems.map(wi => wi.id);
      }
      
      // Limit to reasonable number for boards
      return workItemIds.slice(0, 200);
      
    } catch (error) {
      throw new Error(`Unable to access work items for board '${boardId}' and team '${teamId}'. Error: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  async searchWorkItems(params: WorkItemSearchParams = {}): Promise<WorkItem[]> {
    let workItemIds: number[] = [];

    if (params.wiql) {
      const queryResult = await this.queryWorkItems(params.wiql);
      workItemIds = queryResult.workItems.map(wi => wi.id);
    } else if (params.ids) {
      workItemIds = params.ids;
    } else if (params.board || this.defaultBoard) {
      // If board filtering is requested, get work items from the specific board
      const boardName = params.board || this.defaultBoard!;
      const teamName = params.team;
      
      try {
        const boards = await this.getBoards(teamName);
        const board = boards.find(b => b.name === boardName || b.id === boardName);
        
        if (board) {
          const boardWorkItemIds = await this.getBoardWorkItems(board.id, teamName || this.project);
          workItemIds = boardWorkItemIds;
          
          // Apply additional filters through WIQL if other parameters are provided
          if (params.workItemType || params.state || params.assignedTo || params.createdBy || 
              params.title || params.tags || params.areaPath || params.iterationPath || 
              params.priority || params.severity) {
            
            const whereConditions: string[] = [
              "[System.TeamProject] = @project",
              `[System.Id] IN (${workItemIds.join(',')})`
            ];
            
            if (params.workItemType) {
              whereConditions.push(`[System.WorkItemType] = '${params.workItemType}'`);
            }
            
            if (params.state) {
              whereConditions.push(`[System.State] = '${params.state}'`);
            }
            
            if (params.assignedTo) {
              whereConditions.push(`[System.AssignedTo] CONTAINS '${params.assignedTo}'`);
            }
            
            if (params.createdBy) {
              whereConditions.push(`[System.CreatedBy] CONTAINS '${params.createdBy}'`);
            }
            
            if (params.title) {
              whereConditions.push(`[System.Title] CONTAINS '${params.title}'`);
            }
            
            if (params.tags) {
              whereConditions.push(`[System.Tags] CONTAINS '${params.tags}'`);
            }
            
            if (params.areaPath) {
              whereConditions.push(`[System.AreaPath] UNDER '${params.areaPath}'`);
            }
            
            if (params.iterationPath) {
              whereConditions.push(`[System.IterationPath] UNDER '${params.iterationPath}'`);
            }
            
            if (params.priority) {
              whereConditions.push(`[Microsoft.VSTS.Common.Priority] = ${params.priority}`);
            }
            
            if (params.severity) {
              whereConditions.push(`[Microsoft.VSTS.Common.Severity] = '${params.severity}'`);
            }
            
            const selectFields = params.fields && params.fields.length > 0 
              ? params.fields.map(f => `[${f}]`).join(', ')
              : "[System.Id]";
              
            const wiql = `SELECT ${selectFields} FROM WorkItems WHERE ${whereConditions.join(' AND ')} ORDER BY [System.ChangedDate] DESC`;
            
            const queryResult = await this.queryWorkItems(wiql);
            workItemIds = queryResult.workItems.map(wi => wi.id);
          }
        } else {
          throw new Error(`Board '${boardName}' not found${teamName ? ` in team '${teamName}'` : ''}`);
        }
      } catch (error) {
        throw new Error(`Error accessing board '${boardName}': ${error instanceof Error ? error.message : String(error)}`);
      }
    } else {
      // Build WIQL query from simplified parameters
      const whereConditions: string[] = ["[System.TeamProject] = @project"];
      
      if (params.workItemType) {
        whereConditions.push(`[System.WorkItemType] = '${params.workItemType}'`);
      }
      
      if (params.state) {
        whereConditions.push(`[System.State] = '${params.state}'`);
      }
      
      if (params.assignedTo) {
        whereConditions.push(`[System.AssignedTo] CONTAINS '${params.assignedTo}'`);
      }
      
      if (params.createdBy) {
        whereConditions.push(`[System.CreatedBy] CONTAINS '${params.createdBy}'`);
      }
      
      if (params.title) {
        whereConditions.push(`[System.Title] CONTAINS '${params.title}'`);
      }
      
      if (params.tags) {
        whereConditions.push(`[System.Tags] CONTAINS '${params.tags}'`);
      }
      
      if (params.areaPath) {
        whereConditions.push(`[System.AreaPath] UNDER '${params.areaPath}'`);
      }
      
      if (params.iterationPath) {
        whereConditions.push(`[System.IterationPath] UNDER '${params.iterationPath}'`);
      }
      
      if (params.priority) {
        whereConditions.push(`[Microsoft.VSTS.Common.Priority] = ${params.priority}`);
      }
      
      if (params.severity) {
        whereConditions.push(`[Microsoft.VSTS.Common.Severity] = '${params.severity}'`);
      }
      
      const selectFields = params.fields && params.fields.length > 0 
        ? params.fields.map(f => `[${f}]`).join(', ')
        : "[System.Id]";
        
      const wiql = `SELECT ${selectFields} FROM WorkItems WHERE ${whereConditions.join(' AND ')} ORDER BY [System.ChangedDate] DESC`;
      
      const queryResult = await this.queryWorkItems(wiql);
      workItemIds = queryResult.workItems.map(wi => wi.id);
    }
    
    if (params.limit && params.limit < workItemIds.length) {
      workItemIds = workItemIds.slice(0, params.limit);
    }

    if (workItemIds.length === 0) return [];

    return this.getWorkItems(workItemIds, params.fields, params.expand);
  }
}