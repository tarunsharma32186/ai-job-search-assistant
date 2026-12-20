import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { loadEnvironment } from './config/env.js';
import { createLogger } from './infrastructure/logger.js';
import { createDatabase } from './persistence/database.js';
import { createMcpServer } from './mcp/server.js';

/** Starts the MCP server over stdio. All diagnostics are written to stderr. */
async function main(): Promise<void> {
  const environment = loadEnvironment();
  const logger = createLogger(environment);
  const database = createDatabase(environment.DATABASE_URL, environment.DATABASE_SSL === 'true', logger);
  const server = createMcpServer(logger, database);
  const transport = new StdioServerTransport();
  await server.connect(transport);
  logger.info('AI Job Search Assistant MCP server started', { transport: 'stdio' });
  const shutdown = async (): Promise<void> => {
    logger.info('Shutting down MCP server');
    await server.close();
    await database?.close();
    process.exit(0);
  };
  process.once('SIGINT', () => { void shutdown(); });
  process.once('SIGTERM', () => { void shutdown(); });
}

main().catch((error: unknown) => {
  process.stderr.write(`${JSON.stringify({ level: 'error', message: 'Application startup failed', error: error instanceof Error ? error.message : 'Unknown error' })}\n`);
  process.exitCode = 1;
});
