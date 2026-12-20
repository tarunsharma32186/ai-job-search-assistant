import type { loadEnvironment } from '../config/env.js';

type LogLevel = 'debug' | 'info' | 'warn' | 'error';
type Environment = ReturnType<typeof loadEnvironment>;
const priorities: Record<LogLevel, number> = { debug: 10, info: 20, warn: 30, error: 40 };

/** Writes structured JSON logs to stderr so MCP stdout remains protocol-safe. */
export function createLogger(environment: Environment) {
  const write = (level: LogLevel, message: string, context?: Record<string, unknown>): void => {
    if (priorities[level] < priorities[environment.LOG_LEVEL]) return;
    process.stderr.write(`${JSON.stringify({ timestamp: new Date().toISOString(), level, message, ...context })}\n`);
  };
  return {
    debug: (message: string, context?: Record<string, unknown>): void => write('debug', message, context),
    info: (message: string, context?: Record<string, unknown>): void => write('info', message, context),
    warn: (message: string, context?: Record<string, unknown>): void => write('warn', message, context),
    error: (message: string, context?: Record<string, unknown>): void => write('error', message, context)
  };
}

export type Logger = ReturnType<typeof createLogger>;
