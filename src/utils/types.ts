/** Innings block on the live scorecard (team totals / fall-of-wickets, etc.). */
export interface InningsType {
  team_key?: string;
  /** Pre-formatted score e.g. "185/3 (20)" from live feed */
  score_str?: string;
  runs?: number;
  wickets?: number;
  overs?: string;
  batting_order?: string[];
  [key: string]: unknown;
}

export interface PlayerData {
  key?: string;
  name?: string;
  role?: string;
  team_key?: string;
  [key: string]: unknown;
}

export interface BallByBallData {
  event?: string;
  match_key?: string;
  key: string;
  over?: {
    balls: Array<{
      overs: [number, number];
      index: number;
      comment: string;
      ball_type: string;
      is_dropped?: boolean;
      batting_team: string;
      is_udrs?: boolean;
      team_score: { extras: number; runs: number };
      batsman?: {
        is_six?: boolean;
        is_four?: boolean;
        runs?: number;
        player_key?: string;
      };
      bowler?: {
        is_wicket?: boolean;
        extras?: number;
        no_ball?: boolean;
        bye_runs?: number;
        leg_bye_runs?: number;
        player_key?: string;
      };
      wicket?: {
        player_key: string;
        wicket_type: string;
      };
    }>;
    index: {
      innings: number;
      over_number: number;
    };
  };
  ball?: string;
  commentary?: string;
  over_summary?: object;
}

/** `result` on live scoreboard (includes Player of the Match keys). */
export interface CurrentScoreCardResult {
  msg: string;
  pom?: string[];
  [key: string]: unknown;
}

export interface CurrentScoreCardData {
  first_batting: "a" | "b";
  a: InningsType;
  b: InningsType;
  a_superover?: InningsType;
  b_superover?: InningsType;
  players: PlayerData[];
  result: CurrentScoreCardResult;
  /** Same shape as match detail / web: keyed player entries with nested `player`. */
  otherInfo?: {
    players?: Record<string, unknown>;
    teams?: Record<string, unknown>;
    squad?: Record<string, unknown>;
    [key: string]: unknown;
  };
  status: string;
  match_key: string;
  play_status: string;
  toss: {
    winner: {
      key: string;
      code: string;
      name: string;
      alternate_name: string;
      alternate_code: string;
      gender_name: string;
      country_code: string;
    };
    called: {
      key: string;
      code: string;
      name: string;
      alternate_name: string;
      alternate_code: string;
      gender_name: string;
      country_code: string;
    };
    elected: string;
  };
  target: {
    runs: number;
    balls: number;
    dl_applied: boolean;
  };
}
