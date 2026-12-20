import type { ContactInput, ConnectionMessageInput, ContactNote } from './types.js';
import { userProfile } from '../../config/profile.js';

/** Produces a cautious summary from public information explicitly supplied by the user. */
export function analyzeContact(contact: ContactInput): string {
  const details = [contact.headline, contact.company, contact.publicProfileText].filter(Boolean).join(' ');
  const matchingSkills = userProfile.skills.filter((skill) => details.toLowerCase().includes(skill.toLowerCase()));
  const context = details.length > 0 ? details : 'No additional public profile details were provided.';
  const overlap = matchingSkills.length > 0 ? matchingSkills.join(', ') : 'No direct skill overlap identified from supplied text.';
  return `Contact: ${contact.name}\nContext provided: ${context}\nPotential shared skills: ${overlap}\nSuggested approach: Refer to one specific, genuine point from the supplied profile and ask a concise question. This is a text-based suggestion, not a verified assessment.`;
}

/** Drafts a connection request; it never sends a message or contacts anyone. */
export function generateConnectionMessage(input: ConnectionMessageInput): string {
  const greeting = `Hi ${input.contactName},`;
  const context = input.context.trim();
  if (input.tone === 'friendly') return `${greeting} I came across your work and found it interesting. ${context} I'd appreciate connecting and learning from your experience.`;
  if (input.tone === 'concise') return `${greeting} ${context} I'd be glad to connect.`;
  return `${greeting} I came across your profile and was interested in your experience. ${context} I'd appreciate the opportunity to connect and learn from your perspective.`;
}

/** Creates a validated note object; persistence is handled by the repository layer. */
export function createContactNote(contactName: string, note: string, now = new Date()): ContactNote {
  return { contactName: contactName.trim(), note: note.trim(), createdAt: now.toISOString() };
}
