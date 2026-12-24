import { describe, expect, it, jest } from '@jest/globals';
import { addJob, getJobDashboard, searchJobs, updateJobStatus } from '../src/domain/jobs/jobService.js';
import type { GoogleSheetsRepository, SheetRow } from '../src/persistence/sheets.js';

function createFakeRepository(rows: SheetRow[] = []): GoogleSheetsRepository {
  return {
    read: jest.fn(async () => rows),
    append: jest.fn(async () => undefined),
    updateById: jest.fn(async () => true)
  } as unknown as GoogleSheetsRepository;
}

describe('job service', () => {
  it('stores the original application link', async () => {
    const repository = createFakeRepository();
    const job = await addJob(repository, {
      companyName: 'Example',
      jobTitle: 'Node Developer',
      applicationLink: 'https://example.com/jobs/1'
    }, new Date('2026-12-22T10:00:00.000Z'));

    expect(job.application_link).toBe('https://example.com/jobs/1');
    expect(repository.append).toHaveBeenCalledWith('Jobs', expect.objectContaining({
      application_link: 'https://example.com/jobs/1'
    }));
  });

  it('rejects a duplicate application link', async () => {
    const repository = createFakeRepository([{ application_link: 'https://example.com/jobs/1' }]);

    await expect(addJob(repository, {
      companyName: 'Example',
      jobTitle: 'Node Developer',
      applicationLink: 'https://example.com/jobs/1'
    })).rejects.toThrow('A job with this application link already exists.');
    expect(repository.append).not.toHaveBeenCalled();
  });

  it('preserves the application link when updating status', async () => {
    const repository = createFakeRepository([{
      job_id: 'j-1',
      application_link: 'https://example.com/jobs/1',
      application_date: ''
    }]);

    await expect(updateJobStatus(
      repository,
      'j-1',
      'Applied',
      new Date('2026-12-22T10:00:00.000Z')
    )).resolves.toBe(true);

    expect(repository.updateById).toHaveBeenCalledWith(
      'Jobs',
      'job_id',
      'j-1',
      expect.objectContaining({ status: 'Applied', application_date: '2026-12-22' })
    );
  });

  it('returns false when a job ID does not exist', async () => {
    const repository = createFakeRepository([]);

    await expect(updateJobStatus(repository, 'missing', 'Applied')).resolves.toBe(false);
    expect(repository.updateById).not.toHaveBeenCalled();
  });

  it('filters jobs by status and company', async () => {
    const repository = createFakeRepository([
      { company_name: 'Acme', job_title: 'Node Engineer', status: 'Applied', location: 'Bengaluru', notes: '' },
      { company_name: 'Other Co', job_title: 'Frontend Engineer', status: 'Saved', location: 'Pune', notes: '' }
    ]);

    await expect(searchJobs(repository, { status: 'Applied', companyName: 'acme' }))
      .resolves.toHaveLength(1);
  });

  it('counts jobs by status for the dashboard', async () => {
    const repository = createFakeRepository([
      { status: 'Applied' },
      { status: 'Applied' },
      { status: 'Interview' }
    ]);

    await expect(getJobDashboard(repository)).resolves.toMatchObject({
      total: 3,
      Applied: 2,
      Interview: 1,
      Saved: 0
    });
  });
});
