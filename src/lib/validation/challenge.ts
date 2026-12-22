import { z } from "zod";
import {
  CHALLENGE_TAGS,
  MAX_HEADLINE_LENGTH,
  MAX_TAGS,
  MIN_TAGS,
} from "@/lib/constants";

export const createChallengeSchema = z.object({
  mode: z.enum(["healer", "ally"]),
  publicHeadline: z
    .string()
    .trim()
    .min(1, "Please write a short public headline.")
    .max(
      MAX_HEADLINE_LENGTH,
      `Headline must be ${MAX_HEADLINE_LENGTH} characters or fewer.`
    ),
  privateDetails: z
    .string()
    .trim()
    .min(1, "Please add a few private details for your future partner.")
    .max(3000, "Private details must be 3,000 characters or fewer."),
  tags: z
    .array(z.enum(CHALLENGE_TAGS))
    .min(MIN_TAGS, "Choose at least 1 topic tag.")
    .max(MAX_TAGS, `Choose up to ${MAX_TAGS} topic tags.`),
});

export type CreateChallengeInput = z.infer<typeof createChallengeSchema>;
