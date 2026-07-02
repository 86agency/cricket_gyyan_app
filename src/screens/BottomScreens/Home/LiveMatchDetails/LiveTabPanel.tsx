import React from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import type { CurrentScoreCardData } from "../../../../utils/types";
import type { BattingRow, BowlingRow } from "./matchMappers";
import { formatTossLine, tossWinnerNameFromScoreCard } from "./MatchDetailsInfoTab";

const NAVY = "#133455";

function formatLiveTossBanner(
  card: CurrentScoreCardData | undefined,
  detail: Record<string, unknown> | null,
): string {
  const toss = card?.toss;
  const name = tossWinnerNameFromScoreCard(card);
  if (name && toss?.elected) {
    const elected = String(toss.elected).toLowerCase();
    if (elected === "bat") return `${name} won the toss and elected to bat`;
    if (elected === "field" || elected === "bowl") {
      return `${name} won the toss and elected to field`;
    }
    return `${name} won the toss and elected to ${toss.elected}`;
  }
  return formatTossLine(card, detail);
}

export type LiveTabPanelProps = {
  scoreCard: CurrentScoreCardData | undefined;
  matchDetail: Record<string, unknown> | null;
  scoreSummaryLine: string;
  crrLine: string | null;
  batters: BattingRow[];
  bowlers: BowlingRow[];
  partnershipRuns: number;
  partnershipBalls: number;
  lastWicket: string;
  extrasLine: string;
  tossStatLine: string;
  currentBowlerName: string;
  previousBowlerName: string;
  scoreError?: boolean;
};

function TableHeader({
  title,
  columns,
}: {
  title: string;
  columns: { label: string; flex?: number; align?: "left" | "right" }[];
}) {
  return (
    <View>
      <View style={styles.tableTitleBar}>
        <Text style={styles.tableTitleText}>{title}</Text>
      </View>
      <View style={styles.headerRow}>
        {columns.map((c) => (
          <Text
            key={c.label}
            style={[
              styles.th,
              c.flex != null ? { flex: c.flex } : { flex: 1 },
              c.align === "right" ? styles.thRight : null,
            ]}
            numberOfLines={1}
          >
            {c.label}
          </Text>
        ))}
      </View>
    </View>
  );
}

export function LiveTabPanel({
  scoreCard,
  matchDetail,
  scoreSummaryLine,
  crrLine,
  batters,
  bowlers,
  partnershipRuns,
  partnershipBalls,
  lastWicket,
  extrasLine,
  tossStatLine,
  currentBowlerName,
  previousBowlerName,
  scoreError,
}: LiveTabPanelProps) {
  const tossBanner = formatLiveTossBanner(scoreCard, matchDetail);

  return (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={styles.scrollContent}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.scoreBlock}>
        <View style={styles.scoreRow}>
          <Text style={styles.scorePrimary} numberOfLines={2}>
            {scoreSummaryLine.trim() || "—"}
          </Text>
          {crrLine ? (
            <Text style={styles.crrMuted} numberOfLines={1}>
              {crrLine}
            </Text>
          ) : null}
        </View>
        {tossBanner ? (
          <Text style={styles.tossLine} numberOfLines={4}>
            {tossBanner}
          </Text>
        ) : null}
      </View>

      <View style={styles.card}>
        <TableHeader
          title="Batter"
          columns={[
            { label: "Batter", flex: 2.2, align: "left" },
            { label: "R", flex: 0.55, align: "right" },
            { label: "B", flex: 0.55, align: "right" },
            { label: "4s", flex: 0.55, align: "right" },
            { label: "6s", flex: 0.55, align: "right" },
            { label: "SR", flex: 0.85, align: "right" },
          ]}
        />
        {batters.length ? (
          batters.map((row, idx) => (
            <View key={`bat-${idx}-${row.id}`} style={styles.dataRow}>
              <View style={[styles.nameCell, { flex: 2.2 }]}>
                <Text style={styles.tdName} numberOfLines={1} ellipsizeMode="tail">
                  {row.name}
                </Text>
                {row.isStriker ? <Text style={styles.strikeMark}> *</Text> : null}
              </View>
              <Text style={[styles.tdNum, { flex: 0.55 }]}>{row.runs}</Text>
              <Text style={[styles.tdNum, { flex: 0.55 }]}>{row.balls}</Text>
              <Text style={[styles.tdNum, { flex: 0.55 }]}>{row.fours}</Text>
              <Text style={[styles.tdNum, { flex: 0.55 }]}>{row.sixes}</Text>
              <Text style={[styles.tdNum, { flex: 0.85 }]}>{row.sr}</Text>
            </View>
          ))
        ) : (
          <Text style={styles.emptyRow}>
            {scoreError
              ? "Batting feed unavailable."
              : "Batters will appear when the innings starts."}
          </Text>
        )}
      </View>

      <View style={[styles.card, styles.cardSpaced]}>
        <TableHeader
          title="Bowler"
          columns={[
            { label: "Bowler", flex: 2.4, align: "left" },
            { label: "O", flex: 0.55, align: "right" },
            { label: "M", flex: 0.5, align: "right" },
            { label: "R", flex: 0.5, align: "right" },
            { label: "W", flex: 0.5, align: "right" },
            { label: "ECo", flex: 0.7, align: "right" },
          ]}
        />
        {bowlers.length ? (
          bowlers.map((row, idx) => (
            <View key={`bowl-${idx}-${row.id}`} style={styles.dataRow}>
              <View style={[styles.nameCell, { flex: 2.4 }]}>
                <Text style={styles.tdName} numberOfLines={1} ellipsizeMode="tail">
                  {row.name}
                </Text>
                {row.isCurrentBowler ? (
                  <Text style={styles.strikeMark}> *</Text>
                ) : null}
              </View>
              <Text style={[styles.tdNum, { flex: 0.55 }]}>{row.overs}</Text>
              <Text style={[styles.tdNum, { flex: 0.5 }]}>{row.maidens}</Text>
              <Text style={[styles.tdNum, { flex: 0.5 }]}>{row.runs}</Text>
              <Text style={[styles.tdNum, { flex: 0.5 }]}>{row.wickets}</Text>
              <Text style={[styles.tdNum, { flex: 0.7 }]}>{row.economy}</Text>
            </View>
          ))
        ) : (
          <Text style={styles.emptyRow}>
            {scoreError
              ? "Bowling feed unavailable."
              : "Bowlers will appear when the innings starts."}
          </Text>
        )}
      </View>

      <View style={[styles.card, styles.cardSpaced]}>
        <View style={styles.tableTitleBar}>
          <Text style={styles.tableTitleText}>Stats</Text>
        </View>
        <View style={styles.statsBody}>
          <Text style={styles.statLine}>
            <Text style={styles.statStrong}>Partnership: </Text>
            {partnershipRuns} ({partnershipBalls})
          </Text>
          <Text style={styles.statLine}>
            <Text style={styles.statStrong}>Last Wkt: </Text>
            {lastWicket}
          </Text>
          <Text style={styles.statLine}>
            <Text style={styles.statStrong}>Extras: </Text>
            {extrasLine}
          </Text>
          {currentBowlerName ? (
            <Text style={styles.statLine}>
              <Text style={styles.statStrong}>Current Bowler: </Text>
              {currentBowlerName}
              <Text style={styles.strikeMark}> *</Text>
            </Text>
          ) : null}
          {previousBowlerName ? (
            <Text style={styles.statLine}>
              <Text style={styles.statStrong}>Previous Bowler: </Text>
              {previousBowlerName}
            </Text>
          ) : null}
          <Text style={styles.statLine}>
            <Text style={styles.statStrong}>Toss: </Text>
            {tossStatLine}
          </Text>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1 },
  scrollContent: {
    paddingHorizontal: 12,
    paddingTop: 10,
    paddingBottom: 28,
    gap: 0,
  },
  scoreBlock: {
    marginBottom: 14,
  },
  scoreRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "baseline",
    gap: 10,
  },
  scorePrimary: {
    flex: 1,
    minWidth: 0,
    fontSize: 17,
    fontWeight: "800",
    color: "#0f172a",
  },
  crrMuted: {
    fontSize: 13,
    fontWeight: "600",
    color: "#64748b",
  },
  tossLine: {
    marginTop: 8,
    fontSize: 14,
    fontWeight: "600",
    color: "#dc2626",
    lineHeight: 20,
  },
  card: {
    borderRadius: 10,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: "#e2e8f0",
    overflow: "hidden",
    backgroundColor: "#fff",
  },
  cardSpaced: {
    marginTop: 12,
  },
  tableTitleBar: {
    backgroundColor: NAVY,
    paddingVertical: 10,
    paddingHorizontal: 12,
  },
  tableTitleText: {
    color: "#fff",
    fontSize: 15,
    fontWeight: "800",
  },
  headerRow: {
    flexDirection: "row",
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: "#e2e8f0",
    backgroundColor: "#f8fafc",
  },
  th: {
    fontSize: 11,
    fontWeight: "700",
    color: "#64748b",
  },
  thRight: { textAlign: "right" },
  dataRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 10,
    paddingVertical: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: "#f1f5f9",
  },
  nameCell: {
    flexDirection: "row",
    alignItems: "center",
    minWidth: 0,
    paddingRight: 4,
  },
  tdName: {
    flexShrink: 1,
    minWidth: 0,
    fontSize: 14,
    fontWeight: "700",
    color: "#2563eb",
  },
  tdNum: {
    fontSize: 13,
    fontWeight: "600",
    color: "#0f172a",
    textAlign: "right",
  },
  strikeMark: {
    fontWeight: "900",
    color: "#0f172a",
  },
  emptyRow: {
    padding: 14,
    fontSize: 13,
    color: "#94a3b8",
    fontStyle: "italic",
  },
  statsBody: {
    paddingHorizontal: 12,
    paddingVertical: 12,
    gap: 10,
  },
  statLine: {
    fontSize: 14,
    color: "#1e293b",
    lineHeight: 20,
  },
  statStrong: {
    fontWeight: "800",
    color: "#0f172a",
  },
});
