# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Build Commands
- `npm run build` - Build the TypeScript project
- `npm test` - Run tests (when implemented)
- `npm run lint` - Lint the code (when implemented)
- `npm start` - Start the MCP server (when implemented)

## Code Style Guidelines
- **TypeScript**: Use strict typing with explicit return types
- **Formatting**: Follow 2-space indentation, trailing commas
- **Imports**: Group by external packages first, then internal modules
- **Naming**: camelCase for variables/functions, PascalCase for classes/types
- **Error Handling**: Use typed error responses when possible
- **Modules**: Use ES modules (type: "module" is set in package.json)
- **SDK Usage**: Follow @modelcontextprotocol/sdk patterns for tools and resources

## Project Structure
- `/src` - TypeScript source files
- `/build` - Compiled JavaScript output

This project is a model context protocol server for Azure DevOps REST API. It allows Claude to:

1. **Project Information functionality**:
   - Get current project details including name, description, state, and visibility
   - Get all teams in the current project
   - Get all available work item types (Bug, Task, User Story, Feature, etc.)

2. **Board/Squad functionality**:
   - Get all boards (Kanban/Scrum boards) representing squad organization
   - Get work items from specific boards/squads
   - Filter work items by squad using board parameter
   - Support for default board environment variable

3. **Work Item Query functionality**:
   - Execute WIQL (Work Item Query Language) queries for advanced searching
   - Get specific work items by their IDs with field and expansion options
   - Get single work items by ID with detailed information
   - Search work items using simplified parameters with automatic WIQL generation

4. **Advanced Filtering**:
   - Filter by work item type, state, assignee, creator
   - Search by title, tags, area path, iteration path
   - Filter by priority and severity levels
   - Filter by squad/board organization
   - Date range filtering and complex WIQL expressions

5. **Resource Access**:
   - Access recent work items through MCP resources
   - Access active work items through MCP resources

The server uses the Azure DevOps REST API to interact with comprehensive work item and project data.

## Environment Variables
- `AZURE_DEVOPS_ORGANIZATION` - Azure DevOps organization name (default: 'lhg-ddl')
- `AZURE_DEVOPS_PROJECT` - Azure DevOps project name (default: 'SWISSCAT')
- `AZURE_DEVOPS_PAT` - Personal Access Token for authentication (required)
- `AZURE_DEVOPS_DEFAULT_BOARD` - Default board name for squad filtering (optional)

## API Endpoints Implemented
- `/_apis/projects` - Project information
- `/_apis/projects/{project}/teams` - Team information
- `/{project}/_apis/wit/workitemtypes` - Work item types
- `/{project}/_apis/wit/wiql` - Work item queries (WIQL)
- `/{project}/_apis/wit/workitems` - Work item operations
- `/{project}/{team}/_apis/work/boards` - Board information (squad organization)
- `/{project}/{team}/_apis/work/boards/{board}/boarditems` - Board work items

## Azure DevOps MCP Server Specifications
- This is an MCP Server for Azure DevOps REST API work item and project data
- The user must set the AZURE_DEVOPS_PAT environment variable for API access
- Provides comprehensive work item querying, project information, and team details
- Supports WIQL (Work Item Query Language) for advanced searching capabilities
- Includes simplified search interface for common filtering scenarios
- Supports squad/team organization through board filtering
- Optional default board configuration via AZURE_DEVOPS_DEFAULT_BOARD environment variable
- Focuses on read operations for work items, boards, and project metadata