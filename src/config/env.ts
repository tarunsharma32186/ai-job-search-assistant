import 'dotenv/config';
import { z } from 'zod';

const environmentSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  LOG_LEVEL: z.enum(['debug', 'info', 'warn', 'error']).default('info'),
  GOOGLE_SPREADSHEET_ID: z.string().trim().min(1).optional(),
  GOOGLE_SERVICE_ACCOUNT_KEY_FILE: z.string().trim().min(1).optional()
});

/** Validates process environment variables once at application startup. */
export function loadEnvironment(): z.infer<typeof environmentSchema> {
  const result = environmentSchema.safeParse(process.env);
  if (!result.success) {
    throw new Error(
      `Invalid environment configuration: ${result.error.issues.map((issue) => issue.path.join('.')).join(', ')}`
    );
  }

  const { GOOGLE_SPREADSHEET_ID, GOOGLE_SERVICE_ACCOUNT_KEY_FILE } = result.data;
  if (Boolean(GOOGLE_SPREADSHEET_ID) !== Boolean(GOOGLE_SERVICE_ACCOUNT_KEY_FILE)) {
    throw new Error('Set both GOOGLE_SPREADSHEET_ID and GOOGLE_SERVICE_ACCOUNT_KEY_FILE, or leave both empty.');
  }

  return result.data;
}
