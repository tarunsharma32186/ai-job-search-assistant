import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import type { Logger } from '../infrastructure/logger.js';
import type { Database } from '../persistence/database.js';
import { registerTools } from '../tools/registerTools.js';

/** Builds the MCP server and registers application tools. */
export function createMcpServer(logger: Logger, database: Database): McpServer {
  const server = new McpServer({
    name: 'ai-job-search-assistant',
    version: '1.1.0'
  });

  registerTools(server, logger, database);
  return server;
}
