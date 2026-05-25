import { z } from "zod";

export const WorkItemQuerySchema = z.object({
  wiql: z.string().optional().describe(`WIQL (Work Item Query Language) query string. Examples:
  - Get all work items: "SELECT [System.Id], [System.Title], [System.State] FROM WorkItems WHERE [System.TeamProject] = @project"
  - Filter by work item type: "SELECT * FROM WorkItems WHERE [System.WorkItemType] = 'Bug' AND [System.TeamProject] = @project"
  - Filter by state: "SELECT * FROM WorkItems WHERE [System.State] = 'Active' AND [System.TeamProject] = @project"
  - Filter by assigned user: "SELECT * FROM WorkItems WHERE [System.AssignedTo] = 'user@domain.com' AND [System.TeamProject] = @project"
  - Date range: "SELECT * FROM WorkItems WHERE [System.CreatedDate] >= '2024-01-01' AND [System.TeamProject] = @project"
  - Complex query: "SELECT * FROM WorkItems WHERE [System.WorkItemType] IN ('Bug', 'Task') AND [System.State] <> 'Closed' AND [System.TeamProject] = @project ORDER BY [System.ChangedDate] DESC"`),
  fields: z.array(z.string()).optional().describe("Specific fields to retrieve (e.g., ['System.Id', 'System.Title', 'System.State'])"),
  expand: z.enum(['None', 'Relations', 'Fields', 'Links', 'All']).optional().describe("What to expand in the response")
});

export const WorkItemIdsQuerySchema = z.object({
  ids: z.array(z.number()).describe("Array of work item IDs to retrieve"),
  fields: z.array(z.string()).optional().describe("Specific fields to retrieve"),
  expand: z.enum(['None', 'Relations', 'Fields', 'Links', 'All']).optional().describe("What to expand in the response")
});

export const WorkItemByIdSchema = z.object({
  id: z.number().describe("Work item ID to retrieve"),
  fields: z.array(z.string()).optional().describe("Specific fields to retrieve"),
  expand: z.enum(['None', 'Relations', 'Fields', 'Links', 'All']).optional().describe("What to expand in the response")
});

export const WorkItemSearchSchema = z.object({
  workItemType: z.string().optional().describe("Filter by work item type (e.g., 'Bug', 'Task', 'User Story', 'Feature')"),
  state: z.string().optional().describe("Filter by work item state (e.g., 'Active', 'Closed', 'New', 'Resolved')"),
  assignedTo: z.string().optional().describe("Filter by assigned user (email or display name)"),
  createdBy: z.string().optional().describe("Filter by creator (email or display name)"),
  title: z.string().optional().describe("Filter by title (contains search)"),
  tags: z.string().optional().describe("Filter by tags"),
  areaPath: z.string().optional().describe("Filter by area path"),
  iterationPath: z.string().optional().describe("Filter by iteration path"),
  priority: z.number().optional().describe("Filter by priority"),
  severity: z.string().optional().describe("Filter by severity"),
  board: z.string().optional().describe("Filter by board name or ID (squad/team board)"),
  team: z.string().optional().describe("Team name to search boards within"),
  limit: z.number().optional().describe("Maximum number of results to return (default: 200)"),
  fields: z.array(z.string()).optional().describe("Specific fields to retrieve"),
  expand: z.enum(['None', 'Relations', 'Fields', 'Links', 'All']).optional().describe("What to expand in the response")
});

export const BoardQuerySchema = z.object({
  team: z.string().optional().describe("Team name to get boards for (defaults to project name)")
});

export const BoardWorkItemsSchema = z.object({
  board: z.string().describe("Board name or ID"),
  team: z.string().describe("Team name or ID - required for board work items API"),
  iterationId: z.string().optional().describe("Iteration ID for taskboard work items (if not provided, will get current iteration)"),
  fields: z.array(z.string()).optional().describe("Specific fields to retrieve"),
  expand: z.enum(['None', 'Relations', 'Fields', 'Links', 'All']).optional().describe("What to expand in the response")
});

export const IterationsSchema = z.object({
  team: z.string().optional().describe("Team name to get iterations for (defaults to project default team)")
});