export interface CrisisHelpline {
  region: string;
  label: string;
  contact: string;
  href: string;
  note: string;
}

export const CRISIS_HELPLINES: CrisisHelpline[] = [
  {
    region: "India",
    label: "Tele-MANAS",
    contact: "14416",
    href: "tel:14416",
    note: "Free, 24/7 government mental health helpline (also 1-800-891-4416).",
  },
  {
    region: "India",
    label: "KIRAN",
    contact: "1800-599-0019",
    href: "tel:18005990019",
    note: "24/7 toll-free mental health rehabilitation support.",
  },
  {
    region: "US & Canada",
    label: "Suicide & Crisis Lifeline",
    contact: "988",
    href: "tel:988",
    note: "Free, confidential call or text support, 24/7.",
  },
  {
    region: "Global",
    label: "Find A Helpline",
    contact: "findahelpline.com",
    href: "https://findahelpline.com",
    note: "Free, confidential local crisis lines worldwide.",
  },
];

// Curated, word-boundary-safe crisis & self-harm phrase patterns.
const CRISIS_PATTERNS: RegExp[] = [
  /\bsuicid(e|al)\b/i,
  /\bkill\s+(my\s*self|myself)\b/i,
  /\bend\s+my\s+life\b/i,
  /\bend\s+it\s+all\b/i,
  /\bwant\s+to\s+die\b/i,
  /\bwish\s+i\s+(was|were)\s+dead\b/i,
  /\bbetter\s+off\s+dead\b/i,
  /\bno\s+reason\s+to\s+live\b/i,
  /\bself[\s-]?harm\b/i,
  /\bhurt\s+(my\s*self|myself)\b/i,
  /\bcut(ting)?\s+(my\s*self|myself)\b/i,
  /\boverdos(e|ing)\b/i,
  /\btake\s+my\s+(own\s+)?life\b/i,
  /\bcan'?t\s+(go\s+on|take\s+it\s+anymore)\b/i,
  /\bnot\s+wake\s+up\b/i,
];

export function detectCrisisKeywords(text: string): boolean {
  if (!text || text.trim().length < 4) {
    return false;
  }
  return CRISIS_PATTERNS.some((pattern) => pattern.test(text));
}

export const REPORT_REASONS = [
  "Harassment or unkind behavior",
  "Asked for personal contact info",
  "Unsafe or inappropriate content",
  "Spam or not peer support",
  "Other",
] as const;

export const INACTIVITY_DAYS = 4;
export const INACTIVITY_MS = INACTIVITY_DAYS * 86_400_000;
export const NUDGE_COOLDOWN_MS = 24 * 60 * 60 * 1000;
