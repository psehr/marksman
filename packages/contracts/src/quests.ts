import { z } from "zod";
import { bountyTiers, bountyTierSchema } from "./bounty-tiers";

export const questTypeEnum = z.enum([
  "difficulty_creator",
  "difficulty_hunter",
  "artist_creator",
  "artist_hunter",
  "mapper_creator",
  "mapper_hunter",
]);

export const questRewardSchema = z.union([
  z.literal(50),
  z.literal(75),
  z.literal(100),
]);

export const spotlightClearCountSchema = z.union([
  z.literal(1),
  z.literal(2),
  z.literal(3),
]);

export const artistSpotlightSchema = z.object({
  artistId: z.number().int().positive(),
  name: z.string().trim().min(1),
});

export const mapperSpotlightSchema = z.object({
  osuUserId: z.number().int().positive(),
  name: z.string().trim().min(1),
});

export const difficultyPairsSchema = z.union([
  z.object({
    creatorTier: z.literal(bountyTiers[5].name),
    hunterTier: z.literal(bountyTiers[4].name),
  }),
  z.object({
    creatorTier: z.literal(bountyTiers[4].name),
    hunterTier: z.literal(bountyTiers[3].name),
  }),
]);

export const dailyQuestSchema = z.object({
  date: z.iso.date(),
  difficultyQuest: z.object({
    selectedPair: difficultyPairsSchema,
    creatorReward: questRewardSchema,
    hunterReward: questRewardSchema,
  }),
  artistSpotlight: z.object({
    artist: artistSpotlightSchema,
    clearCount: spotlightClearCountSchema,
    creatorReward: questRewardSchema,
    hunterReward: questRewardSchema,
  }),
  mapperSpotlight: z.object({
    mapper: mapperSpotlightSchema,
    clearCount: spotlightClearCountSchema,
    creatorReward: questRewardSchema,
    hunterReward: questRewardSchema,
  }),
});

export type QuestType = z.infer<typeof questTypeEnum>;
export type QuestReward = z.infer<typeof questRewardSchema>;
export type SpotlightClearCount = z.infer<typeof spotlightClearCountSchema>;
export type ArtistSpotlight = z.infer<typeof artistSpotlightSchema>;
export type MapperSpotlight = z.infer<typeof mapperSpotlightSchema>;
export type DifficultyPair = z.infer<typeof difficultyPairsSchema>;

export type DailyQuest = z.infer<typeof dailyQuestSchema>;
