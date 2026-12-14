import assert from "node:assert/strict";
import { test } from "node:test";
import {
  dailyQuestSchema,
  difficultyPairsSchema,
  questRewardSchema,
  spotlightClearCountSchema,
} from "../../packages/contracts/src/index";

const daily = {
  date: "2026-12-14",
  difficultyQuest: {
    selectedPair: { creatorTier: "Easy", hunterTier: "Normal" },
    creatorReward: 50,
    hunterReward: 75,
  },
  artistSpotlight: {
    artist: { artistId: 123, name: "Fixture artist" },
    clearCount: 2,
    creatorReward: 100,
    hunterReward: 50,
  },
  mapperSpotlight: {
    mapper: { osuUserId: 456, name: "Fixture mapper" },
    clearCount: 3,
    creatorReward: 75,
    hunterReward: 100,
  },
};

test("daily definition preserves six independent rewards through the barrel export", () => {
  assert.deepEqual(dailyQuestSchema.parse(daily), daily);
  for (const theme of ["difficultyQuest", "artistSpotlight", "mapperSpotlight"] as const) {
    for (const reward of ["creatorReward", "hunterReward"] as const) {
      assert.equal(dailyQuestSchema.safeParse({ ...daily, [theme]: { ...daily[theme], [reward]: undefined } }).success, false);
    }
  }
});

test("both selected difficulty pairs qualify", () => {
  for (const pair of [
    { creatorTier: "Easy", hunterTier: "Normal" },
    { creatorTier: "Normal", hunterTier: "Hard" },
  ]) assert.equal(difficultyPairsSchema.safeParse(pair).success, true, JSON.stringify(pair));
});

test("unselected difficulty pairs reject", () => {
  for (const pair of [
    { creatorTier: "Easy", hunterTier: "Hard" },
    { creatorTier: "Normal", hunterTier: "Normal" },
    { creatorTier: "Hard", hunterTier: "Lunatic" },
  ]) assert.equal(difficultyPairsSchema.safeParse(pair).success, false);
});

test("reward and objective numeric boundaries reject coercion and fractions", () => {
  for (const n of [50, 75, 100]) assert.equal(questRewardSchema.safeParse(n).success, true);
  for (const n of [0, 49, 76, 101, 50.5, "50"]) assert.equal(questRewardSchema.safeParse(n).success, false);
  for (const n of [1, 2, 3]) assert.equal(spotlightClearCountSchema.safeParse(n).success, true);
  for (const n of [0, 4, 1.5, "1"]) assert.equal(spotlightClearCountSchema.safeParse(n).success, false);
});

test("daily date rejects timestamps and impossible calendar dates", () => {
  for (const date of ["2026-12-14T00:00:00Z", "2026-02-30", "2026-13-01", "14-12-2026"]) {
    assert.equal(dailyQuestSchema.safeParse({ ...daily, date }).success, false);
  }
});

test("spotlight identities reject invalid IDs and blank names", () => {
  for (const id of [0, -1, 1.5, "123"]) {
    assert.equal(dailyQuestSchema.safeParse({ ...daily, artistSpotlight: { ...daily.artistSpotlight, artist: { artistId: id, name: "Fixture" } } }).success, false);
    assert.equal(dailyQuestSchema.safeParse({ ...daily, mapperSpotlight: { ...daily.mapperSpotlight, mapper: { osuUserId: id, name: "Fixture" } } }).success, false);
  }
  for (const name of ["", "   "]) {
    assert.equal(dailyQuestSchema.safeParse({ ...daily, mapperSpotlight: { ...daily.mapperSpotlight, mapper: { osuUserId: 456, name } } }).success, false);
  }
});
