# Azure DevOps MCP (Model Context Protocol) Server

A Model Context Protocol server that integrates with Azure DevOps REST API, allowing Claude and other LLMs to access comprehensive work item data, project information, and team details from your Azure DevOps organization.

## Features

- 📋 **Work Items**: Query, search, and retrieve work items with flexible filtering
- 🔍 **WIQL Support**: Execute Work Item Query Language queries for advanced searching
- 🏢 **Project Information**: Access project details, teams, and work item types
- 📊 **Flexible Queries**: Search by type, state, assignee, dates, and custom fields
- 🔧 **Type Safety**: Full TypeScript implementation with Zod validation
- 🛡️ **MCP Standards**: Follows Model Context Protocol standards
- 🔒 **Secure Authentication**: Uses Personal Access Token (PAT) authentication

## Prerequisites

- Node.js 18+
- Azure DevOps Personal Access Token (PAT) with Work Items (read) permissions

## Setup

1. Install the package:
```bash
npm install -g mcp_azure_devops
```

2. Register the MCP server in Claude Desktop by updating `~/.claude/config.json`:

```json
{
  "mcpServers": {
    "azure-devops": {
      "command": "npx",
      "args": [
        "mcp_azure_devops"
      ],
      "env": {
        "AZURE_DEVOPS_ORGANIZATION": "your-organization",
        "AZURE_DEVOPS_PROJECT": "your-project",
        "AZURE_DEVOPS_PAT": "your-personal-access-token"
      }
    }
  }
}
```

## Environment Variables

- `AZURE_DEVOPS_ORGANIZATION`: Your Azure DevOps organization name (default: 'lhg-ddl')
- `AZURE_DEVOPS_PROJECT`: Your Azure DevOps project name (default: 'SWISSCAT')
- `AZURE_DEVOPS_PAT`: Your Personal Access Token (required)
- `AZURE_DEVOPS_DEFAULT_BOARD`: Default board name for squad filtering (optional)

## Available Tools

### Project Information
- **getProject**: Get information about the current Azure DevOps project
- **getTeams**: Get all teams in the current project
- **getWorkItemTypes**: Get all available work item types (Bug, Task, User Story, etc.)

### Board/Squad Operations
- **getBoards**: Get all boards (Kanban/Scrum boards) representing squad organization
- **getBoardWorkItems**: Get work items from a specific board/squad

### Work Item Operations
- **queryWorkItems**: Execute WIQL queries for advanced work item searching
- **getWorkItems**: Get specific work items by their IDs
- **getWorkItem**: Get a single work item by ID
- **searchWorkItems**: Search work items using simplified parameters (supports squad/board filtering)

### Resources
- **recent-work-items**: Resource containing recently modified work items
- **active-work-items**: Resource containing active work items

## Development

Run in development mode with live reloading:
```bash
npm run dev
```

Run linting:
```bash
npm run lint
```

Build the project:
```bash
npm run build
```

Configure your MCP locally for development:
```json
{
  "mcpServers": {
    "azure-devops": {
      "command": "node",
      "args": [
        "/ABSOLUTE/PATH/TO/azure_devops_mcp/build/index.js"
      ],
      "env": {
        "AZURE_DEVOPS_ORGANIZATION": "your-organization",
        "AZURE_DEVOPS_PROJECT": "your-project",
        "AZURE_DEVOPS_PAT": "your-personal-access-token"
      }
    }
  }
}
```

## Usage Examples

### Query work items with WIQL
```typescript
// Get all active bugs
await queryWorkItems({
  wiql: "SELECT [System.Id], [System.Title], [System.State] FROM WorkItems WHERE [System.WorkItemType] = 'Bug' AND [System.State] = 'Active' AND [System.TeamProject] = @project"
});

// Get work items assigned to a specific user
await queryWorkItems({
  wiql: "SELECT * FROM WorkItems WHERE [System.AssignedTo] = 'user@domain.com' AND [System.TeamProject] = @project"
});
```

### Search work items with simplified parameters
```typescript
// Search active tasks
await searchWorkItems({
  workItemType: "Task",
  state: "Active",
  limit: 50
});

// Search by title and assignee
await searchWorkItems({
  title: "authentication",
  assignedTo: "john.doe@company.com"
});

// Filter by squad/board
await searchWorkItems({
  board: "Squad Alpha Board",
  state: "Active"
});

// Search within specific team and board
await searchWorkItems({
  team: "Development Team",
  board: "Sprint Board",
  workItemType: "Bug"
});
```

### Work with boards and squads
```typescript
// Get all boards in the project
await getBoards();

// Get boards for a specific team
await getBoards({
  team: "Development Team"
});

// Get all work items from a specific squad board
await getBoardWorkItems({
  board: "Squad Alpha Board"
});

// Get work items from team board with specific fields
await getBoardWorkItems({
  board: "Sprint Board",
  team: "Development Team",
  fields: ["System.Id", "System.Title", "System.State"],
  expand: "Fields"
});
```

### Get specific work items
```typescript
// Get work items by IDs
await getWorkItems({
  ids: [123, 456, 789],
  fields: ["System.Id", "System.Title", "System.State"]
});

// Get single work item with all details
await getWorkItem({
  id: 123,
  expand: "All"
});
```

## Azure DevOps REST API Endpoints

This server integrates with the following Azure DevOps REST API endpoints:
- `/_apis/projects` - Project information
- `/_apis/projects/{project}/teams` - Team information
- `/{project}/_apis/wit/workitemtypes` - Work item types
- `/{project}/_apis/wit/wiql` - Work item queries (WIQL)
- `/{project}/_apis/wit/workitems` - Work item operations
- `/{project}/{team}/_apis/work/boards` - Board information (squad organization)
- `/{project}/{team}/_apis/work/boards/{board}/boarditems` - Board work items

## WIQL Query Examples

### Basic Queries
```sql
-- Get all work items
SELECT [System.Id], [System.Title], [System.State] 
FROM WorkItems 
WHERE [System.TeamProject] = @project

-- Filter by work item type
SELECT * FROM WorkItems 
WHERE [System.WorkItemType] = 'Bug' 
AND [System.TeamProject] = @project

-- Filter by state
SELECT * FROM WorkItems 
WHERE [System.State] = 'Active' 
AND [System.TeamProject] = @project
```

### Advanced Queries
```sql
-- Complex filtering
SELECT * FROM WorkItems 
WHERE [System.WorkItemType] IN ('Bug', 'Task') 
AND [System.State] <> 'Closed' 
AND [System.AssignedTo] = 'user@domain.com'
AND [System.TeamProject] = @project
ORDER BY [System.ChangedDate] DESC

-- Date range queries
SELECT * FROM WorkItems 
WHERE [System.CreatedDate] >= '2024-01-01' 
AND [System.CreatedDate] <= '2024-12-31'
AND [System.TeamProject] = @project

-- Area and iteration path filtering
SELECT * FROM WorkItems 
WHERE [System.AreaPath] UNDER 'MyProject\Feature Team'
AND [System.IterationPath] UNDER 'MyProject\Sprint 1'
AND [System.TeamProject] = @project
```

## Authentication

The server uses Personal Access Token (PAT) authentication. To create a PAT:

1. Go to Azure DevOps → User Settings → Personal Access Tokens
2. Create a new token with **Work Items (read)** permissions
3. Copy the token and set it as the `AZURE_DEVOPS_PAT` environment variable

## License

ISC