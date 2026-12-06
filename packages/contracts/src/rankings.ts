import { z } from "zod";
import { userIdentitySchema } from "./user";

export const rankingsTypeSchema = z.enum(["hunters", "funders"]);

export const rankingsQuerySchema = z.object({
  type: rankingsTypeSchema,
  page: z.coerce.number().int().positive().default(1),
});

export const rankingsRowSchema = z.object({
  rank: z.number().int().positive(),
  user: userIdentitySchema,
  totalBp: z.number().int().positive(),
  completedCount: z.number().int().positive(),
});

export const rankingsPageSchema = z.object({
  entries: z.array(rankingsRowSchema),
  totalCount: z.number().int().nonnegative(),
});

export type RankingsType = z.infer<typeof rankingsTypeSchema>;
export type RankingsQuery = z.infer<typeof rankingsQuerySchema>;
export type RankingsRow = z.infer<typeof rankingsRowSchema>;
export type RankingsPage = z.infer<typeof rankingsPageSchema>;
