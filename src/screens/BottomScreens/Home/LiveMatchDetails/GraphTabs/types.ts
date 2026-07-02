import type { BallByBallData, CurrentScoreCardData } from "../../../../../utils/types";
import type { LiveMatch } from "../../components/LiveMatchCard";

export type StatsSubTab =
  | "ball_map"
  | "win_probability"
  | "partnerships"
  | "run_rate"
  | "manhattan"
  | "worm";

export type MatchStatsGraphProps = {
  match: LiveMatch;
  scoreCard?: CurrentScoreCardData;
  ballRows?: BallByBallData[];
};
