/** Column defs: `value` / `playerId` are keys on each table row. */
export type ScorecardHeaderDef = {
  label: string;
  /** Row field name for this cell */
  value: string;
  /** Row field name for player id when this cell is tappable; empty = not clickable */
  playerId: string;
  flex?: number;
};

/** Cricbuzz-style: Batter | R | B | 4s | 6s | SR | › */
export const scoreCardBattingHeader: ScorecardHeaderDef[] = [
  { label: "Batter", value: "player", playerId: "playerId", flex: 2.35 },
  { label: "R", value: "runs", playerId: "", flex: 0.72 },
  { label: "B", value: "balls", playerId: "", flex: 0.72 },
  { label: "4s", value: "fours", playerId: "", flex: 0.72 },
  { label: "6s", value: "sixes", playerId: "", flex: 0.72 },
  { label: "SR", value: "strike_rate", playerId: "", flex: 0.78 },
  { label: "", value: "chev", playerId: "", flex: 0.38 },
];

export const scoreCardBowlingHeader: ScorecardHeaderDef[] = [
  { label: "Bowler", value: "player", playerId: "playerId", flex: 2 },
  { label: "O", value: "overs", playerId: "", flex: 0.65 },
  { label: "M", value: "maiden_overs", playerId: "", flex: 0.65 },
  { label: "R", value: "runs", playerId: "", flex: 0.65 },
  { label: "W", value: "wickets", playerId: "", flex: 0.65 },
  { label: "ECO", value: "economy", playerId: "", flex: 0.85 },
];

export const scoreCardWicketHeader: ScorecardHeaderDef[] = [
  { label: "Fall Of Wicket", value: "player", playerId: "playerId", flex: 1.8 },
  { label: "Score", value: "score", playerId: "", flex: 1 },
  { label: "Over", value: "overs", playerId: "", flex: 1 },
];

export const scorecardPartnerShipHeader: ScorecardHeaderDef[] = [
  { label: "PartnerShip", value: "player1", playerId: "player1Id", flex: 1.3 },
  { label: "", value: "partnerShipRun", playerId: "", flex: 0.9 },
  { label: "", value: "player2", playerId: "player2Id", flex: 1.3 },
];

export const scoreCardPowerplayHeader: ScorecardHeaderDef[] = [
  { label: "Powerplays", value: "label", playerId: "", flex: 1.2 },
  { label: "Overs", value: "overs", playerId: "", flex: 1.1 },
  { label: "Runs", value: "runs", playerId: "", flex: 1 },
];

export const scoreCardBreakupHeader: ScorecardHeaderDef[] = [
  { label: "Score Breakup", value: "label", playerId: "", flex: 1.7 },
  { label: "Count", value: "count", playerId: "", flex: 0.8 },
  { label: "Runs", value: "runs", playerId: "", flex: 0.8 },
];
