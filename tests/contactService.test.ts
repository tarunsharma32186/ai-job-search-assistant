import { describe, expect, it } from '@jest/globals';
import { analyzeContact, createContactNote, generateConnectionMessage } from '../src/domain/contact/contactService.js';

describe('contact service', () => {
  it('finds skill overlap in supplied public profile text', () => {
    const result = analyzeContact({ name: 'Alex', headline: 'Node.js and TypeScript engineer' });
    expect(result).toContain('Node.js');
    expect(result).toContain('TypeScript');
  });

  it('generates a concise message draft', () => {
    expect(generateConnectionMessage({ contactName: 'Alex', context: 'I would value your advice.', tone: 'concise' }))
      .toBe("Hi Alex, I would value your advice. I'd be glad to connect.");
  });

  it('trims contact notes and emits an ISO timestamp', () => {
    const note = createContactNote(' Alex ', ' Follow up ', new Date('2026-01-01T00:00:00.000Z'));
    expect(note).toEqual({ contactName: 'Alex', note: 'Follow up', createdAt: '2026-01-01T00:00:00.000Z' });
  });
});
