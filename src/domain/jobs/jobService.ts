import { randomUUID } from 'node:crypto';
import type { GoogleSheetsRepository, SheetRow } from '../../persistence/sheets.js';

export const JOB_STATUSES = [
  'Saved',
  'Applied',
  'Screening',
  'Interview',
  'Offer',
  'Rejected',
  'Withdrawn'
] as const;

export type JobStatus = typeof JOB_STATUSES[number];

export interface NewJob {
  companyName: string;
  jobTitle: string;
  applicationLink: string;
  jobDescription?: string | undefined;
  location?: string | undefined;
  workMode?: string | undefined;
  experienceRequired?: string | undefined;
  salaryRange?: string | undefined;
  source?: string | undefined;
  postedDate?: string | undefined;
  status?: JobStatus | undefined;
  priority?: 'High' | 'Medium' | 'Low' | undefined;
  notes?: string | undefined;
}

export interface NewRecruiter {
  fullName: string;
  companyName: string;
  designation?: string | undefined;
  linkedinUrl?: string | undefined;
  email?: string | undefined;
  notes?: string | undefined;
}

/** Adds a job and retains the exact original application URL. */
export async function addJob(
  repository: GoogleSheetsRepository,
  input: NewJob,
  now = new Date()
): Promise<SheetRow> {
  const existingJobs = await repository.read('Jobs');
  const duplicateExists = existingJobs.some((job) => job.application_link === input.applicationLink);

  if (duplicateExists) {
    throw new Error('A job with this application link already exists.');
  }

  const timestamp = now.toISOString();
  const job: SheetRow = {
    job_id: randomUUID(),
    company_id: '',
    company_name: input.companyName,
    job_title: input.jobTitle,
    application_link: input.applicationLink,
    job_description: input.jobDescription ?? '',
    location: input.location ?? '',
    work_mode: input.workMode ?? '',
    experience_required: input.experienceRequired ?? '',
    salary_range: input.salaryRange ?? '',
    source: input.source ?? '',
    posted_date: input.postedDate ?? '',
    date_added: timestamp.slice(0, 10),
    application_date: input.status === 'Applied' ? timestamp.slice(0, 10) : '',
    status: input.status ?? 'Saved',
    priority: input.priority ?? 'Medium',
    notes: input.notes ?? '',
    last_updated: timestamp
  };

  await repository.append('Jobs', job);
  return job;
}

/** Searches jobs by free text, status and company name. */
export async function searchJobs(
  repository: GoogleSheetsRepository,
  filters: {
    query?: string | undefined;
    status?: JobStatus | undefined;
    companyName?: string | undefined;
  }
): Promise<SheetRow[]> {
  const jobs = await repository.read('Jobs');
  const query = filters.query?.toLowerCase();
  const companyName = filters.companyName?.toLowerCase();

  return jobs.filter((job) => {
    if (filters.status && job.status !== filters.status) return false;
    if (companyName && !(job.company_name ?? '').toLowerCase().includes(companyName)) return false;
    if (!query) return true;

    return [job.company_name, job.job_title, job.location, job.notes]
      .some((value) => (value ?? '').toLowerCase().includes(query));
  });
}

/** Updates status fields only; the application URL remains untouched. */
export async function updateJobStatus(
  repository: GoogleSheetsRepository,
  jobId: string,
  status: JobStatus,
  now = new Date()
): Promise<boolean> {
  const jobs = await repository.read('Jobs');
  const job = jobs.find((candidate) => candidate.job_id === jobId);
  if (!job) return false;

  const timestamp = now.toISOString();
  const changes: SheetRow = {
    status,
    last_updated: timestamp
  };

  if (status === 'Applied' && !job.application_date) {
    changes.application_date = timestamp.slice(0, 10);
  }

  return repository.updateById('Jobs', 'job_id', jobId, changes);
}

/** Adds a recruiter with a stable contact identifier. */
export async function addRecruiter(
  repository: GoogleSheetsRepository,
  input: NewRecruiter,
  now = new Date()
): Promise<SheetRow> {
  const timestamp = now.toISOString();
  const recruiter: SheetRow = {
    contact_id: randomUUID(),
    full_name: input.fullName,
    company_id: '',
    company_name: input.companyName,
    designation: input.designation ?? '',
    linkedin_url: input.linkedinUrl ?? '',
    email: input.email ?? '',
    connection_status: 'Not Contacted',
    notes: input.notes ?? '',
    date_added: timestamp.slice(0, 10),
    last_updated: timestamp
  };

  await repository.append('Recruiters', recruiter);
  return recruiter;
}

/** Counts jobs by application status for the dashboard. */
export async function getJobDashboard(
  repository: GoogleSheetsRepository
): Promise<Record<string, number>> {
  const jobs = await repository.read('Jobs');
  const counts: Record<string, number> = { total: jobs.length };

  for (const status of JOB_STATUSES) {
    counts[status] = jobs.filter((job) => job.status === status).length;
  }

  return counts;
}
