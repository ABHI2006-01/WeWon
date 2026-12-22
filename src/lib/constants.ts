export const CHALLENGE_TAGS = [
  "Stress",
  "Career",
  "Study",
  "Relationships",
  "Habits",
  "Loneliness",
  "Overthinking",
  "Other",
] as const;

export type ChallengeTag = (typeof CHALLENGE_TAGS)[number];

export const MAX_ACTIVE_ITEMS = 2;
export const MAX_HEADLINE_LENGTH = 120;
export const MIN_TAGS = 1;
export const MAX_TAGS = 3;
