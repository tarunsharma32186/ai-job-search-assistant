import { ApplicationError } from '../infrastructure/errors.js';
import type { Logger } from '../infrastructure/logger.js';
import { GoogleSheetsRepository } from './sheets.js';

/** Creates the Sheets repository when both configuration values are present. */
export async function createDatabase(
  spreadsheetId: string | undefined,
  keyFile: string | undefined,
  logger: Logger
): Promise<GoogleSheetsRepository | null> {
  if (!spreadsheetId && !keyFile) return null;
  if (!spreadsheetId || !keyFile) {
    throw new ApplicationError(
      'Set both GOOGLE_SPREADSHEET_ID and GOOGLE_SERVICE_ACCOUNT_KEY_FILE.',
      'SHEETS_CONFIGURATION_INCOMPLETE'
    );
  }

  try {
    return await GoogleSheetsRepository.create(spreadsheetId, keyFile, logger);
  } catch (error) {
    logger.error('Google Sheets client initialization failed', {
      error: error instanceof Error ? error.message : 'Unknown error'
    });
    throw new ApplicationError(
      'Google Sheets authentication failed. Check the service-account key file.',
      'SHEETS_AUTHENTICATION_FAILED',
      error instanceof Error ? { cause: error } : undefined
    );
  }
}

export type Database = GoogleSheetsRepository | null;
