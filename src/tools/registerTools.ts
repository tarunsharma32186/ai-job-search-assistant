import { z } from 'zod';
import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import type { Logger } from '../infrastructure/logger.js';
import { getSafeErrorMessage } from '../infrastructure/errors.js';
import { userProfile } from '../config/profile.js';
import { analyzeContact, createContactNote, generateConnectionMessage } from '../domain/contact/contactService.js';
import type { Database } from '../persistence/database.js';

const nonEmptyText = (maximum: number) => z.string().trim().min(1).max(maximum);

/** Registers all supported job-search assistant MCP tools. */
export function registerTools(server: McpServer, logger: Logger, database: Database): void {
  server.tool('get_my_profile', 'Returns the configured career profile and job-search preferences.', {}, async () => ({ content: [{ type: 'text', text: JSON.stringify(userProfile, null, 2) }] }));

  server.tool('analyze_contact', 'Analyzes public profile information supplied by you. Does not scrape LinkedIn.', {
    name: nonEmptyText(120), headline: nonEmptyText(300).optional(), company: nonEmptyText(200).optional(), publicProfileText: nonEmptyText(5000).optional()
  }, async (input) => {
    try {
      return { content: [{ type: 'text', text: analyzeContact(input) }] };
    } catch (error) {
      logger.error('Contact analysis failed', { error: getSafeErrorMessage(error) });
      return { isError: true, content: [{ type: 'text', text: getSafeErrorMessage(error) }] };
    }
  });

  server.tool('generate_connection_message', 'Drafts a LinkedIn connection message. It never sends the message.', {
    contactName: nonEmptyText(120), context: nonEmptyText(500), tone: z.enum(['professional', 'friendly', 'concise']).default('professional')
  }, async (input) => ({ content: [{ type: 'text', text: generateConnectionMessage(input) }] }));

  server.tool('save_contact_note', 'Saves a contact note to PostgreSQL when configured; otherwise returns an unsaved draft.', {
    contactName: nonEmptyText(200), note: nonEmptyText(5000)
  }, async (input) => {
    const note = createContactNote(input.contactName, input.note);
    if (!database) return { content: [{ type: 'text', text: `Not saved: DATABASE_URL is not configured. Draft:\n${JSON.stringify(note, null, 2)}` }] };
    try {
      await database.saveContactNote(note);
      return { content: [{ type: 'text', text: `Contact note saved for ${note.contactName}.` }] };
    } catch (error) {
      logger.error('Contact note persistence failed', { error: getSafeErrorMessage(error) });
      return { isError: true, content: [{ type: 'text', text: 'The contact note could not be saved. No success is being reported.' }] };
    }
  });
}
