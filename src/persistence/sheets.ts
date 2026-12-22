import { google, type sheets_v4 } from 'googleapis';
import { ApplicationError } from '../infrastructure/errors.js';
import type { Logger } from '../infrastructure/logger.js';

export const SHEET_HEADERS = {
  Jobs: ['job_id', 'company_id', 'company_name', 'job_title', 'application_link', 'job_description', 'location', 'work_mode', 'experience_required', 'salary_range', 'source', 'posted_date', 'date_added', 'application_date', 'status', 'priority', 'notes', 'last_updated'],
  Companies: ['company_id', 'company_name', 'website', 'industry', 'location', 'company_size', 'notes', 'date_added', 'last_updated'],
  Recruiters: ['contact_id', 'full_name', 'company_id', 'company_name', 'designation', 'linkedin_url', 'email', 'connection_status', 'notes', 'date_added', 'last_updated'],
  Interactions: ['interaction_id', 'contact_id', 'contact_name', 'company_id', 'interaction_date', 'interaction_type', 'summary', 'follow_up_date', 'follow_up_status', 'notes', 'created_at'],
  Profile: ['profile_key', 'profile_value']
} as const;

export type SheetName = keyof typeof SHEET_HEADERS;
export type SheetRow = Record<string, string>;

const validations: Partial<Record<SheetName, Record<string, string[]>>> = {
  Jobs: {
    status: ['Saved', 'Applied', 'Screening', 'Interview', 'Offer', 'Rejected', 'Withdrawn'],
    priority: ['High', 'Medium', 'Low']
  },
  Recruiters: {
    connection_status: ['Not Contacted', 'Request Sent', 'Connected', 'Replied', 'Referral Requested', 'Not Interested']
  },
  Interactions: {
    interaction_type: ['Connection Request', 'Message', 'Follow-up', 'Call', 'Email', 'Meeting', 'Referral Request', 'Note'],
    follow_up_status: ['Pending', 'Completed', 'Not Required']
  }
};

/** Converts a zero-based column index into a Google Sheets column label. */
function getColumnLabel(zeroBasedIndex: number): string {
  let value = zeroBasedIndex + 1;
  let label = '';
  while (value > 0) {
    const remainder = (value - 1) % 26;
    label = String.fromCharCode(65 + remainder) + label;
    value = Math.floor((value - 1) / 26);
  }
  return label;
}

/** Header-based Google Sheets repository using a service account. */
export class GoogleSheetsRepository {
  private constructor(
    private readonly api: sheets_v4.Sheets,
    private readonly spreadsheetId: string,
    private readonly logger: Logger
  ) {}

  /** Authenticates using a local service-account key file. */
  static async create(spreadsheetId: string, keyFile: string, logger: Logger): Promise<GoogleSheetsRepository> {
    const auth = new google.auth.GoogleAuth({
      keyFile,
      scopes: ['https://www.googleapis.com/auth/spreadsheets']
    });
    const client = await auth.getClient();
    return new GoogleSheetsRepository(google.sheets({ version: 'v4', auth: client }), spreadsheetId, logger);
  }

  /** Creates missing tabs, headers and dropdown validations without overwriting existing data. */
  async setup(): Promise<void> {
    const metadata = await this.api.spreadsheets.get({ spreadsheetId: this.spreadsheetId });
    const existingTabs = new Set((metadata.data.sheets ?? []).map((sheet) => sheet.properties?.title ?? ''));
    const missingTabs = Object.keys(SHEET_HEADERS).filter((name) => !existingTabs.has(name));

    if (missingTabs.length > 0) {
      await this.api.spreadsheets.batchUpdate({
        spreadsheetId: this.spreadsheetId,
        requestBody: { requests: missingTabs.map((title) => ({ addSheet: { properties: { title } } })) }
      });
    }

    for (const [sheetName, headers] of Object.entries(SHEET_HEADERS) as [SheetName, readonly string[]][]) {
      const headerResponse = await this.api.spreadsheets.values.get({
        spreadsheetId: this.spreadsheetId,
        range: `${sheetName}!1:1`
      });
      const currentHeaders = headerResponse.data.values?.[0]?.map(String) ?? [];

      if (currentHeaders.length === 0) {
        await this.api.spreadsheets.values.update({
          spreadsheetId: this.spreadsheetId,
          range: `${sheetName}!A1`,
          valueInputOption: 'RAW',
          requestBody: { values: [[...headers]] }
        });
      } else if (headers.length !== currentHeaders.length || headers.some((header, index) => currentHeaders[index] !== header)) {
        throw new ApplicationError(
          `Unexpected headers in ${sheetName}; setup stopped to protect existing data.`,
          'SHEET_HEADER_MISMATCH'
        );
      }

      const requests: sheets_v4.Schema$Request[] = [];
      for (const [field, options] of Object.entries(validations[sheetName] ?? {})) {
        const columnIndex = headers.indexOf(field);
        if (columnIndex >= 0) {
          requests.push({
            setDataValidation: {
              range: {
                startRowIndex: 1,
                endRowIndex: 1000,
                startColumnIndex: columnIndex,
                endColumnIndex: columnIndex + 1
              },
              rule: {
                condition: {
                  type: 'ONE_OF_LIST',
                  values: options.map((userEnteredValue) => ({ userEnteredValue }))
                },
                strict: true,
                showCustomUi: true
              }
            }
          });
        }
      }

      if (requests.length > 0) {
        await this.api.spreadsheets.batchUpdate({
          spreadsheetId: this.spreadsheetId,
          requestBody: { requests }
        });
      }
    }

    this.logger.info('Google Sheets tracker setup completed', { tabs: Object.keys(SHEET_HEADERS) });
  }

  /** Reads records as objects using the first row as headers. */
  async read<T extends SheetName>(sheet: T): Promise<SheetRow[]> {
    const response = await this.api.spreadsheets.values.get({
      spreadsheetId: this.spreadsheetId,
      range: `${sheet}!A:Z`
    });
    const values = response.data.values ?? [];
    const headers = values[0] ?? [...SHEET_HEADERS[sheet]];

    return values.slice(1)
      .filter((row) => row.some((value) => String(value ?? '').trim() !== ''))
      .map((row) => Object.fromEntries(
        headers.map((header, index) => [String(header), String(row[index] ?? '')])
      ) as SheetRow);
  }

  /** Appends a record in canonical column order without evaluating user text as a formula. */
  async append<T extends SheetName>(sheet: T, record: SheetRow): Promise<void> {
    await this.api.spreadsheets.values.append({
      spreadsheetId: this.spreadsheetId,
      range: `${sheet}!A:A`,
      valueInputOption: 'RAW',
      insertDataOption: 'INSERT_ROWS',
      requestBody: { values: [[...SHEET_HEADERS[sheet]].map((header) => record[header] ?? '')] }
    });
  }

  /** Updates a record by stable ID, locating its current row at update time. */
  async updateById<T extends SheetName>(
    sheet: T,
    idField: string,
    id: string,
    changes: SheetRow
  ): Promise<boolean> {
    const response = await this.api.spreadsheets.values.get({
      spreadsheetId: this.spreadsheetId,
      range: `${sheet}!A:Z`
    });
    const values = response.data.values ?? [];
    const headers = (values[0] ?? []).map(String);
    const idColumnIndex = headers.indexOf(idField);

    if (idColumnIndex < 0) {
      throw new ApplicationError(`Missing ${idField} in ${sheet}.`, 'SHEET_SCHEMA_INVALID');
    }

    const rowIndex = values.findIndex((row, index) => index > 0 && String(row[idColumnIndex] ?? '') === id);
    if (rowIndex < 0) return false;

    const updatedRow = headers.map((header, columnIndex) =>
      changes[header] ?? String(values[rowIndex]?.[columnIndex] ?? '')
    );
    const lastColumn = getColumnLabel(headers.length - 1);
    const sheetRowNumber = rowIndex + 1;

    await this.api.spreadsheets.values.update({
      spreadsheetId: this.spreadsheetId,
      range: `${sheet}!A${sheetRowNumber}:${lastColumn}${sheetRowNumber}`,
      valueInputOption: 'RAW',
      requestBody: { values: [updatedRow] }
    });

    return true;
  }
}
