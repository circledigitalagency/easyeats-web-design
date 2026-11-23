import { ALLOWED_EXTENSIONS, MAX_FILE_BYTES, TOPICS } from './types';

export interface FormValues {
  fullName: string;
  email: string;
  business: string;
  topic: string;
  subject: string;
  message: string;
  existingRef: string;
  consent: boolean;
  file: File | null;
}

export type FieldKey = 'fullName' | 'email' | 'topic' | 'subject' | 'message' | 'file' | 'consent' | 'existingRef';
export type Errors = Partial<Record<FieldKey, string>>;

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const REF = /^EZ-[A-Z0-9]{6}$/i;

export function fileProblem(f: File): string | null {
  const ext = f.name.split('.').pop()?.toLowerCase() ?? '';
  if (!(ALLOWED_EXTENSIONS as readonly string[]).includes(ext)) return `That file type isn't allowed. Use ${ALLOWED_EXTENSIONS.join(', ').toUpperCase()}.`;
  if (f.size > MAX_FILE_BYTES) return 'That file is larger than 10 MB. Choose a smaller one.';
  return null;
}

/** Same rules the server must enforce (FR-679 to FR-686). Whitespace is trimmed first. */
export function validate(v: FormValues): Errors {
  const e: Errors = {};
  if (!v.fullName.trim()) e.fullName = 'Enter your full name';
  if (!v.email.trim()) e.email = 'Enter your email address';
  else if (!EMAIL.test(v.email.trim())) e.email = 'Enter a valid email address, like name@example.com';
  if (!TOPICS.some((t) => t.id === v.topic)) e.topic = 'Choose a topic';
  if (!v.subject.trim()) e.subject = 'Enter a subject';
  if (!v.message.trim()) e.message = 'Tell us what you need help with';
  if (v.existingRef.trim() && !REF.test(v.existingRef.trim())) e.existingRef = 'A tracking ID looks like EZ-7K3QPX';
  if (v.file) {
    const p = fileProblem(v.file);
    if (p) e.file = p;
  }
  if (!v.consent) e.consent = 'Please tick the box to let us process your request';
  return e;
}
