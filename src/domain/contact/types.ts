export interface ContactInput {
  name: string;
  headline?: string | undefined;
  company?: string | undefined;
  publicProfileText?: string | undefined;
}

export interface ContactNote {
  contactName: string;
  note: string;
  createdAt: string;
}

export interface ConnectionMessageInput {
  contactName: string;
  context: string;
  tone: 'professional' | 'friendly' | 'concise';
}
