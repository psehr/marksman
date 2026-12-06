import { rankingsQuerySchema } from "@marksman/contracts";
import { Router } from "express";
import { getRankings } from "../services/rankings";

export const rankingsRouter = Router();

rankingsRouter.get("/", async (req, res) => {
  const parsedQuery = rankingsQuerySchema.safeParse(req.query);

  if (!parsedQuery.success)
    return res.status(400).json({
      code: "INVALID_RANKINGS_QUERY",
      error: "Invalid rankings query provided.",
    });

  const rankings = await getRankings(parsedQuery.data);

  return res.json(rankings);
});
