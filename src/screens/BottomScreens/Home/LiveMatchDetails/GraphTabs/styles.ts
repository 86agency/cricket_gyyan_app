import { StyleSheet } from "react-native";
import { Colors } from "../../../../../Theme/colors";
import { NAVY, TEAM_B_GREEN, TEAL } from "./constants";

export const chartStyles = StyleSheet.create({
  wrap: {
    backgroundColor: "#fafafa",
    borderRadius: 10,
    paddingVertical: 12,
    paddingHorizontal: 4,
    overflow: "hidden",
  },
  chartRow: {
    flexDirection: "row",
    alignItems: "stretch",
  },
  yAxisCaption: {
    width: 28,
    justifyContent: "center",
    alignItems: "center",
  },
  yAxisCaptionText: {
    fontSize: 10,
    fontWeight: "600",
    color: Colors.textMuted,
    transform: [{ rotate: "-90deg" }],
    width: 72,
    textAlign: "center",
  },
  chartTitle: {
    fontSize: 13,
    fontWeight: "800",
    color: Colors.text,
    textAlign: "center",
    marginBottom: 8,
    letterSpacing: 0.5,
  },
  legendRow: {
    flexDirection: "row",
    justifyContent: "center",
    gap: 20,
    marginTop: 10,
    paddingHorizontal: 8,
    flexWrap: "wrap",
  },
  legendItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    maxWidth: "45%",
  },
  legendLine: {
    width: 22,
    height: 3,
    borderRadius: 2,
  },
  legendText: {
    fontSize: 12,
    fontWeight: "700",
    flexShrink: 1,
  },
});

export const styles = StyleSheet.create({
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingBottom: 28,
    paddingTop: 4,
  },
  card: {
    backgroundColor: Colors.white,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 14,
  },
  chartCardOuter: {
    paddingHorizontal: 0,
    paddingVertical: 8,
    marginBottom: 12,
    overflow: "hidden",
  },
  chartsColumn: {
    gap: 0,
  },
  subCard: {
    backgroundColor: "#f3f4f6",
    borderRadius: 12,
    padding: 14,
    marginBottom: 12,
  },
  subCardTitle: {
    fontSize: 13,
    fontWeight: "800",
    color: Colors.text,
    marginBottom: 12,
    letterSpacing: 0.5,
  },
  kvRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: "#e5e7eb",
  },
  kvLabel: {
    fontSize: 13,
    fontWeight: "600",
    color: Colors.text,
    flex: 1,
    paddingRight: 8,
  },
  kvVal: {
    fontSize: 18,
    fontWeight: "800",
  },
  chipBar: {
    flexDirection: "row",
    gap: 10,
    paddingVertical: 6,
    marginBottom: 10,
  },
  chip: {
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 20,
    backgroundColor: "#E2E8F0",
  },
  chipOn: {
    backgroundColor: TEAL,
  },
  chipTxt: {
    fontSize: 12,
    fontWeight: "700",
    color: "#475569",
  },
  chipTxtOn: {
    color: "#fff",
  },
  faceFallback: {
    backgroundColor: "#e2e8f0",
    alignItems: "center",
    justifyContent: "center",
  },
  faceFallbackTxt: {
    fontSize: 15,
    fontWeight: "800",
    color: "#64748b",
  },
  psRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 16,
  },
  psSide: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    minWidth: 0,
  },
  psSideRight: {
    justifyContent: "flex-end",
  },
  psNameBlock: {
    flex: 1,
    minWidth: 0,
  },
  psNameBlockRight: {
    flex: 1,
    minWidth: 0,
    alignItems: "flex-end",
  },
  psName: {
    fontSize: 13,
    fontWeight: "700",
    color: Colors.text,
  },
  psNameRight: {
    textAlign: "right",
  },
  psSub: {
    fontSize: 11,
    fontWeight: "600",
    color: Colors.textMuted,
    marginTop: 2,
  },
  psSubRight: {
    textAlign: "right",
  },
  psMid: {
    width: 88,
    alignItems: "center",
    paddingHorizontal: 4,
  },
  psTotal: {
    fontSize: 14,
    fontWeight: "800",
    color: Colors.text,
    textAlign: "center",
  },
  psBarTrack: {
    flexDirection: "row",
    width: "100%",
    height: 6,
    borderRadius: 3,
    overflow: "hidden",
    marginTop: 8,
  },
  psBarLeft: {
    height: 6,
    backgroundColor: NAVY,
  },
  psBarRight: {
    height: 6,
    backgroundColor: "#d1d5db",
  },
  psBarEmpty: {
    flex: 1,
    height: 6,
    borderRadius: 3,
    backgroundColor: "#e5e7eb",
  },
  psDivider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: Colors.border,
  },
  emptyCard: {
    backgroundColor: Colors.white,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 20,
    alignItems: "center",
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: "800",
    color: Colors.text,
    marginBottom: 8,
  },
  emptyBody: {
    fontSize: 13,
    color: Colors.textMuted,
    textAlign: "center",
    lineHeight: 20,
  },
  graphHelpTitle: {
    fontSize: 15,
    fontWeight: "800",
    color: Colors.text,
    marginBottom: 6,
  },
  graphHelp: {
    fontSize: 12,
    color: Colors.textMuted,
    lineHeight: 18,
    marginBottom: 12,
  },
  ballStrip: {
    maxHeight: 48,
  },
  ballStripInner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingVertical: 4,
  },
  ballCircle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: "center",
    justifyContent: "center",
  },
  ballCircleEmpty: {
    backgroundColor: "#f8fafc",
    borderWidth: 1,
    borderColor: "#e2e8f0",
  },
  ballCircleTxt: {
    fontSize: 11,
    fontWeight: "800",
  },
  winBarTrack: {
    flexDirection: "row",
    height: 12,
    borderRadius: 6,
    overflow: "hidden",
  },
  winBarA: {
    backgroundColor: NAVY,
  },
  winBarB: {
    backgroundColor: TEAM_B_GREEN,
  },
  winLegend: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 12,
    gap: 8,
  },
  winLegendTxt: {
    fontSize: 12,
    fontWeight: "700",
    flex: 1,
  },
  inningsSegOuter: {
    flexDirection: "row",
    backgroundColor: "#e2e8f0",
    borderRadius: 10,
    padding: 3,
    marginBottom: 12,
    gap: 4,
  },
  inningsSegBtn: {
    flex: 1,
    paddingVertical: 9,
    paddingHorizontal: 6,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
  },
  inningsSegBtnOn: {
    backgroundColor: Colors.white,
  },
  inningsSegTxt: {
    fontSize: 12,
    fontWeight: "600",
    color: "#64748b",
    textAlign: "center",
  },
  inningsSegTxtOn: {
    color: "#0f172a",
    fontWeight: "800",
  },
  runRateFilterRow: {
    flexDirection: "row",
    gap: 8,
    marginBottom: 10,
    paddingHorizontal: 2,
  },
  runRateFilterChip: {
    flex: 1,
    paddingVertical: 9,
    paddingHorizontal: 6,
    borderRadius: 20,
    backgroundColor: "#e2e8f0",
    alignItems: "center",
    justifyContent: "center",
  },
  runRateFilterChipOn: {
    backgroundColor: Colors.white,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: "#e2e8f0",
    shadowColor: "#000",
    shadowOpacity: 0.08,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 1 },
    elevation: 2,
  },
  runRateFilterChipTxt: {
    fontSize: 12,
    fontWeight: "700",
    color: "#64748b",
  },
  runRateFilterChipTxtOn: {
    color: "#0f172a",
    fontWeight: "800",
  },
  runRateChartTitle: {
    fontSize: 13,
    fontWeight: "700",
    color: Colors.textMuted,
    marginBottom: 6,
  },
  runRateLegendRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 14,
    marginTop: 10,
    paddingHorizontal: 4,
    alignItems: "center",
  },
  runRateLegendItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  runRateLegendDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  runRateLegendTxt: {
    fontSize: 11,
    fontWeight: "700",
    color: Colors.text,
  },
  statsOverFooter: {
    fontSize: 11,
    fontWeight: "600",
    color: Colors.textMuted,
    marginTop: 8,
    paddingHorizontal: 4,
    lineHeight: 16,
  },
});
