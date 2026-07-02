import React from "react";
import { StyleSheet, Text, View } from "react-native";
import type { CommentaryType, RecentBallCircle } from "./matchMappers";

type Props = {
  circles: Array<RecentBallCircle | null>;
  /** e.g. "5" for 5th over — from live ball data */
  overDisplay?: string;
  /** Total runs in that over so far (socket / REST) */
  overTotalRuns?: number;
  /** Live dark score strip: border + over-total contrast */
  tone?: "default" | "liveDark";
};

function circleColors(kind: CommentaryType | null): {
  bg: string;
  text: string;
  border: string;
} {
  if (kind == null) {
    return { bg: "#FFFFFF", text: "#CBD5E1", border: "#E2E8F0" };
  }
  switch (kind) {
    case "wicket":
      return { bg: "#FEE2E2", text: "#DC2626", border: "#FECACA" };
    case "six":
      return { bg: "#DCFCE7", text: "#15803D", border: "#BBF7D0" };
    case "four":
      return { bg: "#ECFDF3", text: "#16A34A", border: "#86EFAC" };
    case "zero":
      return { bg: "#F1F5F9", text: "#64748B", border: "#E2E8F0" };
    case "one":
    case "two":
    case "three":
      return { bg: "#EEF2FF", text: "#3730A3", border: "#C7D2FE" };
    case "wide":
      return { bg: "#1e3a5f", text: "#FFFFFF", border: "#0b1b4b" };
    case "noball":
      return { bg: "#FFEDD5", text: "#C2410C", border: "#FDBA74" };
    case "bat":
    default:
      return { bg: "#F8FAFC", text: "#475569", border: "#E2E8F0" };
  }
}

const RecentBallsStrip = ({
  circles,
  overDisplay,
  overTotalRuns,
  tone = "default",
}: Props) => {
  const showOverTotal =
    overDisplay != null &&
    overDisplay !== "" &&
    typeof overTotalRuns === "number" &&
    !Number.isNaN(overTotalRuns);

  const liveDark = tone === "liveDark";

  return (
    <View style={[styles.wrap, liveDark && styles.wrapLiveDark]}>
      <View style={[styles.captionRow, liveDark && styles.captionRowLiveDark]}>
        <Text style={[styles.caption, liveDark && styles.captionLiveDark]}>
          Recent (last 6 balls)
        </Text>
        <View style={styles.captionRightCluster}>
          {showOverTotal ? (
            <Text style={[styles.overTotal, liveDark && styles.overTotalLiveDark]}>
              {overTotalRuns} runs
            </Text>
          ) : null}
        </View>
      </View>
      <View style={styles.row}>
        {circles.map((c, i) => {
          const col = circleColors(c?.kind ?? null);
          return (
            <View
              key={`slot-${i}-${c?.id ?? "empty"}`}
              style={[
                styles.circle,
                {
                  backgroundColor: col.bg,
                  borderColor: col.border,
                },
              ]}
            >
              <Text style={[styles.label, { color: col.text }]}>
                {c ? c.label : "—"}
              </Text>
            </View>
          );
        })}
      </View>
    </View>
  );
};

export default RecentBallsStrip;

const SIZE = 28;

const styles = StyleSheet.create({
  wrap: {
    marginTop: 4,
    paddingTop: 6,
    paddingBottom: 8,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: "#E2E8F0",
  },
  wrapLiveDark: {
    marginTop: 6,
    marginBottom: 2,
    paddingTop: 10,
    paddingBottom: 14,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: "#334155",
  },
  captionRowLiveDark: {
    marginBottom: 6,
  },
  captionRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 6,
    marginBottom: 5,
    flexWrap: "wrap",
  },
  captionRightCluster: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "flex-end",
    gap: 8,
    flexShrink: 1,
    minWidth: 0,
  },
  caption: {
    fontSize: 10,
    fontWeight: "700",
    color: "#64748B",
    letterSpacing: 0.15,
  },
  captionLiveDark: {
    color: "#94a3b8",
  },
  overTotal: {
    fontSize: 11,
    fontWeight: "800",
    color: "#0b1b4b",
  },
  overTotalLiveDark: {
    color: "#94a3b8",
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 4,
    paddingRight: 0,
    paddingVertical: 2,
  },
  circle: {
    width: SIZE,
    height: SIZE,
    borderRadius: SIZE / 2,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  label: {
    fontSize: 11,
    fontWeight: "900",
  },
});
