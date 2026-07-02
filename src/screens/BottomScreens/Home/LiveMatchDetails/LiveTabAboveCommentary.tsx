import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import type { CommentaryInningsChip } from "./matchMappers";

type Props = {
  battingSummaryLine: string;
  batters: unknown[];
  bowlers: unknown[];
  /** Web-style KK / PZ chips next to “Ball-by-Ball Commentary”. */
  inningsChips?: CommentaryInningsChip[];
  selectedCommentaryInnings?: 0 | 1;
  onSelectCommentaryInnings?: (slot: 0 | 1) => void;
};
/** Commentary title + innings chips (without batter/bowler summary boxes). */
export function LiveTabAboveCommentary({
  battingSummaryLine: _battingSummaryLine,
  batters: _batters,
  bowlers: _bowlers,
  inningsChips,
  selectedCommentaryInnings,
  onSelectCommentaryInnings,
}: Props) {
  return (
    <View style={styles.wrap}>
      <View style={styles.commentaryTitleRow}>
        <Text style={styles.commentaryTitle} numberOfLines={1}>
          Ball-by-Ball Commentary
        </Text>
        {inningsChips &&
        inningsChips.length >= 2 &&
        onSelectCommentaryInnings &&
        selectedCommentaryInnings != null ? (
          <View style={styles.chipRow}>
            {inningsChips.map((c) => {
              const active = selectedCommentaryInnings === c.slot;
              return (
                <Pressable
                  key={`inn-chip-${c.slot}`}
                  onPress={() => onSelectCommentaryInnings(c.slot)}
                  style={({ pressed }) => [
                    styles.inningsChip,
                    active ? styles.inningsChipActive : styles.inningsChipIdle,
                    pressed && styles.inningsChipPressed,
                  ]}
                >
                  <Text
                    style={[
                      styles.inningsChipText,
                      active && styles.inningsChipTextActive,
                    ]}
                    numberOfLines={1}
                  >
                    {c.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    paddingHorizontal: 12,
    paddingTop: 4,
    paddingBottom: 2,
  },
  commentaryTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
    marginTop: 8,
    marginBottom: 4,
  },
  commentaryTitle: {
    flex: 1,
    minWidth: 0,
    fontSize: 15,
    fontWeight: "800",
    color: "#0f172a",
  },
  chipRow: {
    flexDirection: "row",
    alignItems: "center",
    flexShrink: 0,
    gap: 6,
  },
  inningsChip: {
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 18,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: "#cbd5e1",
  },
  inningsChipIdle: {
    backgroundColor: "#e2e8f0",
  },
  inningsChipActive: {
    backgroundColor: "#0b1b4b",
    borderColor: "#0b1b4b",
  },
  inningsChipPressed: {
    opacity: 0.88,
  },
  inningsChipText: {
    fontSize: 12,
    fontWeight: "800",
    color: "#1e293b",
    letterSpacing: 0.3,
  },
  inningsChipTextActive: {
    color: "#ffffff",
  },
});
