CREATE TABLE IF NOT EXISTS contact_notes (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  contact_name VARCHAR(200) NOT NULL,
  note TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT contact_notes_name_not_blank CHECK (length(trim(contact_name)) > 0),
  CONSTRAINT contact_notes_note_not_blank CHECK (length(trim(note)) > 0)
);

CREATE INDEX IF NOT EXISTS idx_contact_notes_contact_name ON contact_notes (contact_name);
