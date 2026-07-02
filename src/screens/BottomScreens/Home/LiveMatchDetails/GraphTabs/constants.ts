import { Colors } from "../../../../../Theme/colors";
import type { StatsSubTab } from "./types";

export const NAVY = "#0b1b4b";
export const TEAM_B_GREEN = "#166534";
export const TEAL = Colors?.primary ?? "#0f766e";
export const CHART_BG = "#fafafa";

export const STATS_CHIPS: { id: StatsSubTab; label: string }[] = [
  // { id: "ball_map", label: "Ball Map" },
  // { id: "win_probability", label: "Win %" },
  { id: "partnerships", label: "Partnerships" },
  { id: "run_rate", label: "Run Rate" },
  { id: "manhattan", label: "Manhattan" },
  { id: "worm", label: "Worm" },
];
