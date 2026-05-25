import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { 
  WorkItemQuerySchema,
  WorkItemIdsQuerySchema,
  WorkItemByIdSchema,
  WorkItemSearchSchema,
  BoardQuerySchema,
  BoardWorkItemsSchema,
  IterationsSchema
} from "./types.js";
import { AzureDevOpsClient } from "./azureDevOpsClient.js";

function createErrorResponse(error: unknown, context?: string): { content: Array<{ type: "text"; text: string }>; isError: boolean } {
  const errorMessage = error instanceof Error ? error.message : String(error);
  
  let friendlyMessage: string;
  let suggestions: string[] = [];
  
  if (errorMessage.includes('401')) {
    friendlyMessage = 'Azure DevOps authentication failed.';
    suggestions = [
      'Verify AZURE_DEVOPS_PAT environment variable is set correctly',
      'Check that your Personal Access Token is valid and not expired',
      'Ensure the PAT has "Work items (read)" permissions',
      'Create a new PAT at: https://dev.azure.com/[organization]/_usersSettings/tokens'
    ];
  } else if (errorMessage.includes('403')) {
    friendlyMessage = 'Azure DevOps access denied - insufficient permissions.';
    suggestions = [
      'Verify your PAT has "Work items (read)" permissions for this project',
      'Check if you have access to the specified project and organization',
      'Contact your Azure DevOps administrator to grant appropriate permissions',
      'Verify AZURE_DEVOPS_ORGANIZATION and AZURE_DEVOPS_PROJECT are correct'
    ];
  } else if (errorMessage.includes('404')) {
    friendlyMessage = 'Azure DevOps resource not found.';
    suggestions = [
      'Verify AZURE_DEVOPS_ORGANIZATION environment variable is correct',
      'Verify AZURE_DEVOPS_PROJECT environment variable is correct',
      'Check that the project exists and is accessible to you',
      'Ensure organization name matches exactly (case-sensitive)'
    ];
    if (context?.includes('board')) {
      suggestions.push('Use getBoards() tool first to see available boards',
                      'Board names are case-sensitive - check exact spelling');
    }
  } else if (errorMessage.includes('400')) {
    friendlyMessage = 'Azure DevOps API request error - invalid parameters.';
    suggestions = [
      'Check your query syntax if using WIQL queries',
      'Verify field names are correct (use System.FieldName format)',
      'Ensure work item IDs exist and are accessible',
      'Check that team and board names are spelled correctly'
    ];
  } else if (errorMessage.includes('AZURE_DEVOPS_PAT environment variable is required')) {
    friendlyMessage = 'Azure DevOps Personal Access Token is missing.';
    suggestions = [
      'Set AZURE_DEVOPS_PAT environment variable with your Personal Access Token',
      'Create a PAT at: https://dev.azure.com/[organization]/_usersSettings/tokens',
      'Ensure the PAT has "Work items (read)" permissions',
      'Restart Claude Desktop after setting the environment variable'
    ];
  } else {
    friendlyMessage = `Azure DevOps API error: ${errorMessage}`;
    suggestions = [
      'Check your network connection',
      'Verify all environment variables are set correctly',
      'Try the operation again in a few moments'
    ];
  }
  
  const fullMessage = `${friendlyMessage}\n\n🔧 **Troubleshooting suggestions:**\n${suggestions.map(s => `• ${s}`).join('\n')}`;
  
  return {
    content: [
      {
        type: "text",
        text: fullMessage
      }
    ],
    isError: true
  };
}

export function setupMcpServer(): McpServer {
  const server = new McpServer({
    name: "azure-devops-mcp",
    version: "1.0.0"
  });

  let azureDevOpsClient: AzureDevOpsClient;
  try {
    azureDevOpsClient = new AzureDevOpsClient();
  } catch (error) {
    throw new Error('Failed to initialize Azure DevOps client: ' + (error instanceof Error ? error.message : String(error)));
  }

  // ============= Project Information Tools =============

  server.tool(
    "getProject",
    "Get comprehensive information about the current Azure DevOps project. Returns project name, description, state (wellFormed/createPending/deleting/new), visibility (private/public), and metadata. Use this to understand the project context before querying work items.",
    {},
    async () => {
      try {
        const project = await azureDevOpsClient.getProject();
        
        return {
          content: [
            {
              type: "text",
              text: JSON.stringify(project, null, 2)
            }
          ]
        };
      } catch (error) {
        return createErrorResponse(error, 'project');
      }
    }
  );

  server.tool(
    "getTeams",
    "Get all teams within the current Azure DevOps project. Teams organize work and have their own boards, backlogs, and dashboards. Use this to understand team structure before filtering by specific teams or accessing team boards.",
    {},
    async () => {
      try {
        const teams = await azureDevOpsClient.getTeams();
        
        return {
          content: [
            {
              type: "text",
              text: JSON.stringify(teams, null, 2)
            }
          ]
        };
      } catch (error) {
        return createErrorResponse(error, 'teams');
      }
    }
  );

  server.tool(
    "getWorkItemTypes",
    "Get all available work item types for the project (Bug, Task, User Story, Feature, Epic, Issue, Test Case, etc.). Each type has specific fields, states, and transitions. Use this to understand what types are available before filtering or creating queries.",
    {},
    async () => {
      try {
        const workItemTypes = await azureDevOpsClient.getWorkItemTypes();
        
        return {
          content: [
            {
              type: "text",
              text: JSON.stringify(workItemTypes, null, 2)
            }
          ]
        };
      } catch (error) {
        return createErrorResponse(error, 'workItemTypes');
      }
    }
  );

  // ============= Board/Squad Tools =============

  server.tool(
    "getBoards",
    "Get all Kanban and Scrum boards for the project or a specific team. Boards represent squad/team organization and contain work items in various columns (New, Active, Resolved, Closed, etc.). Use this to discover available boards before filtering work items by squad/team. Specify 'team' parameter to get boards for a specific team, or omit to get all boards.",
    BoardQuerySchema.shape,
    async (params) => {
      try {
        const boards = await azureDevOpsClient.getBoards(params.team);
        
        return {
          content: [
            {
              type: "text",
              text: JSON.stringify(boards, null, 2)
            }
          ]
        };
      } catch (error) {
        return createErrorResponse(error, 'boards');
      }
    }
  );

  server.tool(
    "getBoardWorkItems",
    "Get all work items currently displayed on a specific board/squad. This is the most effective way to see what a specific team/squad is working on. The board parameter accepts either board name (e.g., 'Stories') or board ID. The team parameter is REQUIRED and must be the exact team name. Use getTeams() first to see available teams. Optionally specify iterationId to get work items from a specific iteration.",
    BoardWorkItemsSchema.shape,
    async (params) => {
      try {
        const boards = await azureDevOpsClient.getBoards(params.team);
        const board = boards.find(b => b.name === params.board || b.id === params.board);
        
        if (!board) {
          const availableBoards = boards.map(b => b.name).join(', ');
          return {
            content: [
              {
                type: "text",
                text: `Board '${params.board}' not found in team '${params.team}'. Available boards: ${availableBoards || 'none'}`
              }
            ],
            isError: true
          };
        }
        
        const workItemIds = await azureDevOpsClient.getBoardWorkItems(board.id, params.team, params.iterationId);
        
        if (workItemIds.length === 0) {
          return {
            content: [
              {
                type: "text",
                text: `No work items found for board '${params.board}' in team '${params.team}'. This may mean the board is empty or work items are in different states.`
              }
            ]
          };
        }
        
        const workItems = await azureDevOpsClient.getWorkItems(workItemIds, params.fields, params.expand);
        
        return {
          content: [
            {
              type: "text",
              text: JSON.stringify({
                board: {
                  id: board.id,
                  name: board.name,
                  team: params.team
                },
                iterationId: params.iterationId || 'current',
                workItemCount: workItems.length,
                totalWorkItemIds: workItemIds.length,
                workItems: workItems
              }, null, 2)
            }
          ]
        };
      } catch (error) {
        return createErrorResponse(error, 'board-workitems');
      }
    }
  );

  server.tool(
    "getIterations",
    "Get all iterations (sprints) for a specific team. Iterations define the time periods for sprint planning and help organize work items by time-boxed periods. Each iteration has start/finish dates and a current status. Use this to understand available iterations before filtering work items by iteration.",
    IterationsSchema.shape,
    async (params) => {
      try {
        const iterations = await azureDevOpsClient.getIterations(params.team);
        
        return {
          content: [
            {
              type: "text",
              text: JSON.stringify({
                team: params.team || 'default',
                totalIterations: iterations.length,
                iterations: iterations
              }, null, 2)
            }
          ]
        };
      } catch (error) {
        return createErrorResponse(error, 'iterations');
      }
    }
  );

  // ============= Work Item Query Tools =============

  server.tool(
    "queryWorkItems",
    "Execute advanced WIQL (Work Item Query Language) queries for complex work item searches. Use this for sophisticated filtering that isn't possible with simple search. Examples: date ranges, multiple conditions, specific field comparisons, hierarchical queries. If no WIQL provided, returns recent work items. WIQL format: 'SELECT [fields] FROM WorkItems WHERE [conditions] ORDER BY [field]'.",
    WorkItemQuerySchema.shape,
    async (params) => {
      try {
        let wiql = params.wiql;
        
        if (!wiql) {
          wiql = "SELECT [System.Id], [System.Title], [System.WorkItemType], [System.State], [System.AssignedTo], [System.CreatedDate] FROM WorkItems WHERE [System.TeamProject] = @project ORDER BY [System.ChangedDate] DESC";
        }
        
        const queryResult = await azureDevOpsClient.queryWorkItems(wiql);
        
        if (queryResult.workItems.length === 0) {
          return {
            content: [
              {
                type: "text",
                text: "No work items found matching the query."
              }
            ]
          };
        }
        
        const workItemIds = queryResult.workItems.map(wi => wi.id);
        const workItems = await azureDevOpsClient.getWorkItems(workItemIds, params.fields, params.expand);
        
        return {
          content: [
            {
              type: "text",
              text: JSON.stringify({
                query: queryResult,
                workItems: workItems
              }, null, 2)
            }
          ]
        };
      } catch (error) {
        return createErrorResponse(error, 'wiql-query');
      }
    }
  );

  server.tool(
    "getWorkItems",
    "Retrieve specific work items when you know their IDs (e.g., from search results or board queries). Efficient for getting detailed information about specific items. Use 'fields' parameter to get only needed fields (reduces response size). Use 'expand' parameter to include relations, links, or all details.",
    WorkItemIdsQuerySchema.shape,
    async (params) => {
      try {
        const workItems = await azureDevOpsClient.getWorkItems(params.ids, params.fields, params.expand);
        
        return {
          content: [
            {
              type: "text",
              text: JSON.stringify(workItems, null, 2)
            }
          ]
        };
      } catch (error) {
        return createErrorResponse(error, 'workitems-by-ids');
      }
    }
  );

  server.tool(
    "getWorkItem",
    "Get detailed information about a single work item by ID. Use this when you need comprehensive details about one specific item. The 'expand' parameter can include 'Relations' (parent/child links), 'Fields' (all field values), 'Links' (hyperlinks), or 'All' (everything).",
    WorkItemByIdSchema.shape,
    async (params) => {
      try {
        const workItem = await azureDevOpsClient.getWorkItem(params.id, params.fields, params.expand);
        
        return {
          content: [
            {
              type: "text",
              text: JSON.stringify(workItem, null, 2)
            }
          ]
        };
      } catch (error) {
        return createErrorResponse(error, 'workitem-by-id');
      }
    }
  );

  server.tool(
    "searchWorkItems",
    "Search work items using simple, intuitive parameters instead of complex WIQL. Perfect for common searches like 'find all active bugs assigned to John' or 'show tasks from Squad Alpha'. Supports board/squad filtering - use 'board' parameter with board name to filter by squad. Automatically builds optimized WIQL queries. Use 'limit' to control result size (default: 200).",
    WorkItemSearchSchema.shape,
    async (params) => {
      try {
        // Use the comprehensive searchWorkItems method from the client which properly handles board filtering
        const workItems = await azureDevOpsClient.searchWorkItems(params);
        
        if (workItems.length === 0) {
          let message = "No work items found matching the search criteria.";
          if (params.board) {
            message += ` Note: Board filtering was applied for '${params.board}'.`;
          }
          return {
            content: [
              {
                type: "text",
                text: message
              }
            ]
          };
        }
        
        return {
          content: [
            {
              type: "text",
              text: JSON.stringify({
                totalFound: workItems.length,
                searchCriteria: {
                  ...params,
                  boardFiltering: params.board ? `Applied board filter: ${params.board}` : 'No board filter applied'
                },
                workItems: workItems
              }, null, 2)
            }
          ]
        };
      } catch (error) {
        return createErrorResponse(error, 'search-workitems');
      }
    }
  );

  // ============= Resources =============

  server.resource(
    "recent-work-items",
    `https://dev.azure.com/${process.env.AZURE_DEVOPS_ORGANIZATION}/${process.env.AZURE_DEVOPS_PROJECT}/_workitems/recent`,
    async (uri, _extra) => {
      const workItems = await azureDevOpsClient.searchWorkItems({ limit: 50 });
      const jsonData = JSON.stringify(workItems);
      
      return {
        contents: [
          {
            uri: uri.toString(),
            text: jsonData,
            mimeType: "application/json"
          }
        ],
        _meta: {}
      };
    }
  );

  server.resource(
    "active-work-items",
    `https://dev.azure.com/${process.env.AZURE_DEVOPS_ORGANIZATION}/${process.env.AZURE_DEVOPS_PROJECT}/_workitems/active`,
    async (uri, _extra) => {
      const workItems = await azureDevOpsClient.searchWorkItems({ 
        state: 'Active',
        limit: 100 
      });
      const jsonData = JSON.stringify(workItems);
      
      return {
        contents: [
          {
            uri: uri.toString(),
            text: jsonData,
            mimeType: "application/json"
          }
        ],
        _meta: {}
      };
    }
  );

  return server;
}