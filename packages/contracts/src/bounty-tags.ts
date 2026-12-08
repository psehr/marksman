import { z } from "zod";

export const bountyTagSchema = z.object({
  name: z.string().trim().min(1).max(30),
  description: z.string().trim().min(1).nullable(),
});

export const MAX_BOUNTY_TAGS = 8;

export const bountyTagListSchema = z.array(bountyTagSchema).max(MAX_BOUNTY_TAGS);

export type BountyTag = z.infer<typeof bountyTagSchema>;
export type BountyTagList = z.infer<typeof bountyTagListSchema>;

export const predefinedBountyTags = [
  {
    name: "Jumps",
    description:
      "Focuses heavily on jumps, i.e. circles spaced far apart that require the player to move towards, slow down to hit, then speed up to move towards the next object.",
  },
  {
    name: "Streams",
    description:
      "Patterns requiring continuous note hits, typically more than 9 notes.",
  },
  {
    name: "Bursts",
    description: "Patterns requiring consecutively tapping 5-9 note groups.",
  },
  {
    name: "Hybrid",
    description: "Maps featuring a balanced mix of skillsets.",
  },
  {
    name: "Finger-Control",
    description:
      "Uses complex applications of rhythms in order to test the player's tapping ability.",
  },
  {
    name: "Aim-Control",
    description:
      "Patterns with velocity or direction changes which strongly go against a player's natural movement pattern.",
  },
  {
    name: "Flow-Aim",
    description:
      "Patterns with fully continuous cursor movement, usually due to a combination of wide angles and little time between objects.",
  },
  {
    name: "Slider Tech",
    description:
      "Tests uncommon skills involving sliders, such as heavy use of kicksliders or aim on complex slidershapes.",
  },
  {
    name: "Alt",
    description:
      "Colloquial term for maps which use rhythms that encourage the player to alternate notes. Typically distinct from burst or stream maps.",
  },
  { name: "Old Mapping", description: "Features an older mapping style." },
  {
    name: "Reading",
    description:
      "Patterns that make identifying object order, timing, or cursor path challenging.",
  },
  {
    name: "Tech",
    description:
      "Maps emphasizing unconventional patterns and technical execution.",
  },
  {
    name: "Spaced Streams",
    description:
      "Streams featuring substantial spacing between consecutive objects.",
  },
  {
    name: "Cutstreams",
    description:
      "Streams featuring abrupt increases in spacing between certain notes.",
  },
  {
    name: "Gimmick",
    description:
      "Maps centered on unusual gameplay concepts or mechanics outside common skillsets.",
  },
  {
    name: "Doubles",
    description: "Patterns featuring frequent groups of two consecutive notes.",
  },
  {
    name: "Triples",
    description:
      "Patterns featuring frequent groups of three consecutive notes.",
  },
  {
    name: "Deathstreams",
    description: "Maps featuring exceptionally long, uninterrupted streams.",
  },
  {
    name: "Squares",
    description: "Maps featuring frequent square-shaped jump patterns.",
  },
  {
    name: "High AR",
    description:
      "Maps featuring faster approach rates, typically at or above 10.33.",
  },
  {
    name: "Density",
    description:
      "Tests reading of many simultaneously visible objects, through low AR, dense patterning, or both.",
  },
  {
    name: "Speed",
    description:
      "Maps requiring fast tapping and/or aim, typically featuring higher BPMs.",
  },
  {
    name: "Precision",
    description: "Maps featuring higher CS, requiring more precise aim.",
  },
  {
    name: "Stamina",
    description:
      "Tests sustained tapping and/or aim over extended sections with limited recovery.",
  },
  {
    name: "Consistency",
    description:
      "Tests reliable execution across sustained or repeated challenging sections.",
  },
  {
    name: "Variable BPM",
    description:
      "Maps featuring tempo changes that require adapting tapping and aim timing.",
  },
] as const satisfies readonly BountyTag[];
