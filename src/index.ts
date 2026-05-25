#!/usr/bin/env node

import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { setupMcpServer } from './mcpServer.js';

// Create server instance for stdio
const server = setupMcpServer();

// Handle process errors
process.on('uncaughtException', (error: Error & { code?: string }) => {
  if (error.code === 'EPIPE') {
    console.error('Client disconnected unexpectedly');
    process.exit(0);
  } else {
    console.error('Uncaught exception:', error);
    process.exit(1);
  }
});

process.on('unhandledRejection', (reason, promise) => {
  console.error('Unhandled rejection at:', promise, 'reason:', reason);
  process.exit(1);
});

// Connect the server to stdio transport
server.connect(new StdioServerTransport());