import { randomUUID } from 'node:crypto';
import { z } from 'zod';
import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { userProfile } from '../config/profile.js';
import { analyzeContact, createContactNote, generateConnectionMessage } from '../domain/contact/contactService.js';
import { addJob, addRecruiter, getJobDashboard, JOB_STATUSES, searchJobs, updateJobStatus } from '../domain/jobs/jobService.js';
import { getSafeErrorMessage } from '../infrastructure/errors.js';
import type { Logger } from '../infrastructure/logger.js';
import type { Database } from '../persistence/database.js';

const text = (maximumLength: number) => z.string().trim().min(1).max(maximumLength);
const optionalText = (maximumLength: number) => text(maximumLength).optional();
const httpUrl = z.string().trim().url().max(2048).refine((value) => {
  try {
    const protocol = new URL(value).protocol;
    return protocol === 'http:' || protocol === 'https:';
  } catch {
    return false;
  }
}, 'Only HTTP and HTTPS URLs are supported.');
const status = z.enum(JOB_STATUSES);
const unavailable = 'Google Sheets is not configured. Set GOOGLE_SPREADSHEET_ID and GOOGLE_SERVICE_ACCOUNT_KEY_FILE, then restart the MCP server.';
const output = (data: unknown) => ({ content: [{ type: 'text' as const, text: JSON.stringify(data, null, 2) }] });

/** Registers all job tracking and networking MCP tools. */
export function registerTools(server: McpServer, logger: Logger, database: Database): void {
  server.tool('setup_job_tracker', 'Creates five tracker tabs, headers and dropdowns without overwriting existing data.', {}, async () => {
    if (!database) return { isError: true, content: [{ type: 'text', text: unavailable }] };
    try {
      await database.setup();
      return output({ success: true, message: 'Tracker tabs and dropdowns are ready.' });
    } catch (error) {
      logger.error('Sheet setup failed', { error: getSafeErrorMessage(error) });
      return { isError: true, content: [{ type: 'text', text: getSafeErrorMessage(error) }] };
    }
  });

  server.tool('get_my_profile', 'Returns your configured career profile and job-search preferences.', {}, async () => output(userProfile));

  server.tool('add_job', 'Adds a job; applicationLink must be the original job-posting URL.', {
    companyName: text(200),
    jobTitle: text(200),
    applicationLink: httpUrl,
    jobDescription: optionalText(10000),
    location: optionalText(200),
    workMode: optionalText(50),
    experienceRequired: optionalText(100),
    salaryRange: optionalText(100),
    source: optionalText(100),
    postedDate: optionalText(30),
    status: status.optional(),
    priority: z.enum(['High', 'Medium', 'Low']).optional(),
    notes: optionalText(3000)
  }, async (input) => {
    if (!database) return { isError: true, content: [{ type: 'text', text: unavailable }] };
    try {
      return output(await addJob(database, input));
    } catch (error) {
      logger.error('Add job failed', { error: getSafeErrorMessage(error) });
      return { isError: true, content: [{ type: 'text', text: getSafeErrorMessage(error) }] };
    }
  });

  server.tool('search_jobs', 'Search jobs by keyword, status or company.', {
    query: optionalText(200),
    status: status.optional(),
    companyName: optionalText(200)
  }, async (input) => {
    if (!database) return { isError: true, content: [{ type: 'text', text: unavailable }] };
    try {
      return output(await searchJobs(database, input));
    } catch (error) {
      logger.error('Search jobs failed', { error: getSafeErrorMessage(error) });
      return { isError: true, content: [{ type: 'text', text: getSafeErrorMessage(error) }] };
    }
  });

  server.tool('update_job_status', 'Updates status by job_id without changing application_link.', {
    jobId: text(80),
    status
  }, async ({ jobId, status: nextStatus }) => {
    if (!database) return { isError: true, content: [{ type: 'text', text: unavailable }] };
    try {
      return output({
        updated: await updateJobStatus(database, jobId, nextStatus),
        jobId,
        status: nextStatus
      });
    } catch (error) {
      logger.error('Job status update failed', { error: getSafeErrorMessage(error) });
      return { isError: true, content: [{ type: 'text', text: getSafeErrorMessage(error) }] };
    }
  });

  server.tool('get_job_dashboard', 'Returns total jobs and counts by application status.', {}, async () => {
    if (!database) return { isError: true, content: [{ type: 'text', text: unavailable }] };
    try {
      return output(await getJobDashboard(database));
    } catch (error) {
      logger.error('Dashboard failed', { error: getSafeErrorMessage(error) });
      return { isError: true, content: [{ type: 'text', text: getSafeErrorMessage(error) }] };
    }
  });

  server.tool('add_recruiter', 'Adds a recruiter or professional contact.', {
    fullName: text(120),
    companyName: text(200),
    designation: optionalText(160),
    linkedinUrl: httpUrl.optional(),
    email: z.string().trim().email().max(254).optional(),
    notes: optionalText(3000)
  }, async (input) => {
    if (!database) return { isError: true, content: [{ type: 'text', text: unavailable }] };
    try {
      return output(await addRecruiter(database, input));
    } catch (error) {
      logger.error('Add recruiter failed', { error: getSafeErrorMessage(error) });
      return { isError: true, content: [{ type: 'text', text: getSafeErrorMessage(error) }] };
    }
  });

  server.tool('update_contact_status', 'Updates a recruiter connection status by contact_id.', {
    contactId: text(80),
    connectionStatus: z.enum(['Not Contacted', 'Request Sent', 'Connected', 'Replied', 'Referral Requested', 'Not Interested'])
  }, async ({ contactId, connectionStatus }) => {
    if (!database) return { isError: true, content: [{ type: 'text', text: unavailable }] };
    try {
      return output({
        updated: await database.updateById('Recruiters', 'contact_id', contactId, {
          connection_status: connectionStatus,
          last_updated: new Date().toISOString()
        }),
        contactId,
        connectionStatus
      });
    } catch (error) {
      logger.error('Contact status update failed', { error: getSafeErrorMessage(error) });
      return { isError: true, content: [{ type: 'text', text: getSafeErrorMessage(error) }] };
    }
  });

  server.tool('log_interaction', 'Logs a recruiter interaction and optional follow-up.', {
    contactId: optionalText(80),
    contactName: optionalText(120),
    companyId: optionalText(80),
    interactionType: z.enum(['Connection Request', 'Message', 'Follow-up', 'Call', 'Email', 'Meeting', 'Referral Request', 'Note']),
    summary: text(3000),
    followUpDate: optionalText(30),
    followUpStatus: z.enum(['Pending', 'Completed', 'Not Required']).default('Not Required'),
    notes: optionalText(3000)
  }, async (input) => {
    if (!database) return { isError: true, content: [{ type: 'text', text: unavailable }] };
    try {
      const now = new Date();
      const row = {
        interaction_id: randomUUID(),
        contact_id: input.contactId ?? '',
        contact_name: input.contactName ?? '',
        company_id: input.companyId ?? '',
        interaction_date: now.toISOString().slice(0, 10),
        interaction_type: input.interactionType,
        summary: input.summary,
        follow_up_date: input.followUpDate ?? '',
        follow_up_status: input.followUpStatus,
        notes: input.notes ?? '',
        created_at: now.toISOString()
      };
      await database.append('Interactions', row);
      return output(row);
    } catch (error) {
      logger.error('Interaction logging failed', { error: getSafeErrorMessage(error) });
      return { isError: true, content: [{ type: 'text', text: getSafeErrorMessage(error) }] };
    }
  });

  server.tool('get_follow_ups', 'Lists pending follow-ups.', {}, async () => {
    if (!database) return { isError: true, content: [{ type: 'text', text: unavailable }] };
    try {
      return output((await database.read('Interactions')).filter((row) => row.follow_up_status === 'Pending'));
    } catch (error) {
      logger.error('Follow-up retrieval failed', { error: getSafeErrorMessage(error) });
      return { isError: true, content: [{ type: 'text', text: getSafeErrorMessage(error) }] };
    }
  });

  server.tool('analyze_contact', 'Analyzes public profile details supplied by you; does not scrape LinkedIn.', {
    name: text(120),
    headline: optionalText(300),
    company: optionalText(200),
    publicProfileText: optionalText(5000)
  }, async (input) => {
    try {
      return { content: [{ type: 'text', text: analyzeContact(input) }] };
    } catch (error) {
      logger.error('Contact analysis failed', { error: getSafeErrorMessage(error) });
      return { isError: true, content: [{ type: 'text', text: getSafeErrorMessage(error) }] };
    }
  });

  server.tool('generate_connection_message', 'Drafts a LinkedIn connection message; never sends it.', {
    contactName: text(120),
    context: text(500),
    tone: z.enum(['professional', 'friendly', 'concise']).default('professional')
  }, async (input) => ({
    content: [{ type: 'text', text: generateConnectionMessage(input) }]
  }));

  server.tool('save_contact_note', 'Saves a contact note as a Note interaction.', {
    contactName: text(200),
    note: text(5000)
  }, async (input) => {
    if (!database) return { isError: true, content: [{ type: 'text', text: unavailable }] };
    const note = createContactNote(input.contactName, input.note);
    try {
      await database.append('Interactions', {
        interaction_id: randomUUID(),
        contact_id: '',
        contact_name: note.contactName,
        company_id: '',
        interaction_date: note.createdAt.slice(0, 10),
        interaction_type: 'Note',
        summary: note.note,
        follow_up_date: '',
        follow_up_status: 'Not Required',
        notes: '',
        created_at: note.createdAt
      });
      return { content: [{ type: 'text', text: `Contact note saved for ${note.contactName}.` }] };
    } catch (error) {
      logger.error('Contact note save failed', { error: getSafeErrorMessage(error) });
      return { isError: true, content: [{ type: 'text', text: 'The contact note could not be saved.' }] };
    }
  });
}
