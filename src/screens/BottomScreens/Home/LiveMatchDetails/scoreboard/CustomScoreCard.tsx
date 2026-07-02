import { useNavigation } from "@react-navigation/native";
import React, { useCallback } from "react";
import {
  FlatList,
  ListRenderItem,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { Colors } from "../../../../../Theme/colors";
import type { ScorecardHeaderDef } from "./scorecardHeaders";
import { SCOREBOARD_THEME } from "./scoreboardTheme";

export type ScorecardVariant =
  | "batting"
  | "bowling"
  | "breakup"
  | "fow"
  | "partnership"
  | "powerplay";

type Row = Record<string, string>;

type Props = {
  headers: ScorecardHeaderDef[];
  tableData: Row[];
  variant?: ScorecardVariant;
  captainKey?: string;
  keeperKey?: string;
};

const BATTING_STAT_KEYS = new Set([
  "runs",
  "balls",
  "fours",
  "sixes",
  "strike_rate",
]);
const BATTER_LIKE_HEADER_BG = "#A7BCE3";
const BATTER_LIKE_HEADER_TEXT = "#1A2B4B";

export const CustomScoreCard = ({
  headers,
  tableData,
  variant = "powerplay",
  captainKey,
  keeperKey,
}: Props) => {
  const navigation = useNavigation<any>();

  const onPlayerPress = useCallback(
    (playerId: string, name: string) => {
      if (!playerId?.trim()) return;
      navigation.navigate("BrowsePlayerDetail", {
        player: {
          id: playerId,
          key: playerId,
          name,
          player_key: playerId,
        },
      });
    },
    [navigation],
  );

  const getCellAlign = (
    value: string,
    colIndex: number,
    total: number,
  ): "left" | "center" | "right" => {
    if (variant === "batting") {
      if (value === "player") return "left";
      if (value === "chev") return "right";
      if (BATTING_STAT_KEYS.has(value)) return "right";
    }
    if (colIndex === 0) return "left";
    if (colIndex === total - 1) return "right";
    return "center";
  };

  const renderHeader = () => (
    <View
      style={[
        styles.headerRow,
        (variant === "bowling" || variant === "fow" || variant === "breakup") &&
          styles.headerRowBatterTint,
      ]}
    >
      {headers.map((header, index) => {
        if (header.value === "chev" && !String(header.label ?? "").trim()) {
          return (
            <View
              key={`h-chev-${index}`}
              style={{ flex: header.flex ?? 0.38 }}
            />
          );
        }
        const align = getCellAlign(header.value, index, headers.length);
        return (
          <Text
            key={`${header.value}-${index}`}
            style={[
              styles.headerText,
              (variant === "bowling" || variant === "fow" || variant === "breakup") &&
                styles.headerTextBatterTint,
              {
                flex: header.flex ?? 1,
                textAlign: align,
              },
            ]}
          >
            {header.label}
          </Text>
        );
      })}
    </View>
  );

  const renderRow: ListRenderItem<Row> = ({ item, index }) => {
    const bg =
      index % 2 === 0 ? SCOREBOARD_THEME.rowEven : SCOREBOARD_THEME.rowOdd;

    return (
      <View style={[styles.row, { backgroundColor: bg }]}>
        {headers.map((header, colIndex) => {
          const raw = String(item[header.value] ?? "—");
          const pidField = header.playerId;
          const pid = pidField ? String(item[pidField] ?? "").trim() : "";
          const align = getCellAlign(header.value, colIndex, headers.length);
          const flex = header.flex ?? 1;

          const navigate = () => onPlayerPress(pid, raw);

          if (variant === "batting" && header.value === "player") {
            const rowPlayerId = String(item.playerId ?? "").trim();
            const isCaptain =
              !!captainKey && captainKey === rowPlayerId;
            const isKeeper =
              !!keeperKey && keeperKey === rowPlayerId;
            const statusLine = item.status?.trim() ?? "";
            const showStrikerStar = String(item["is_striker"] ?? "") === "1";
            return (
              <TouchableOpacity
                key={header.value}
                activeOpacity={0.7}
                onPress={() => onPlayerPress(rowPlayerId, raw)}
                disabled={!rowPlayerId}
                style={[styles.playerCell, { flex }]}
              >
                <Text style={[styles.playerName, { textAlign: "left" }]}>
                  {raw}
                  {isCaptain ? (
                    <Text style={styles.roleSuffix}> (C)</Text>
                  ) : null}
                  {isKeeper ? (
                    <Text style={styles.roleSuffix}> (WK)</Text>
                  ) : null}
                  {showStrikerStar ? (
                    <Text style={styles.strikerStar}> *</Text>
                  ) : null}
                </Text>
                {statusLine ? (
                  <Text style={styles.dismissalUnder} numberOfLines={4}>
                    {statusLine}
                  </Text>
                ) : null}
              </TouchableOpacity>
            );
          }

          if (variant === "batting" && BATTING_STAT_KEYS.has(header.value)) {
            return (
              <Text
                key={header.value}
                style={[styles.battingStat, { flex, textAlign: "right" }]}
                numberOfLines={2}
              >
                {raw}
              </Text>
            );
          }

          if (variant === "batting" && header.value === "chev") {
            return (
              <Text
                key={header.value}
                style={[styles.rowChevron, { flex }]}
              >
                {raw || "›"}
              </Text>
            );
          }

          if (variant === "bowling" && header.value === "player") {
            const rowPlayerId = String(item.playerId ?? "").trim();
            const showBowlerStar = String(item.isCurrentBowler ?? "") === "1";
            return (
              <TouchableOpacity
                key={header.value}
                activeOpacity={0.7}
                onPress={() => onPlayerPress(rowPlayerId, raw)}
                disabled={!rowPlayerId}
                style={{ flex }}
              >
                <Text style={[styles.bowlerName, { textAlign: align }]}>
                  {raw}
                  {showBowlerStar ? (
                    <Text style={styles.strikerStar}> *</Text>
                  ) : null}
                </Text>
              </TouchableOpacity>
            );
          }

          if (variant === "bowling" && header.value === "wickets") {
            return (
              <Text
                key={header.value}
                style={[styles.cell, styles.wicketsBold, { flex, textAlign: align }]}
              >
                {raw}
              </Text>
            );
          }

          if (variant === "fow" && header.value === "player") {
            return (
              <Text
                key={header.value}
                style={[styles.cell, styles.fowName, { flex, textAlign: "left" }]}
                numberOfLines={3}
              >
                {raw}
              </Text>
            );
          }

          if (variant === "partnership" && header.value === "player1") {
            return (
              <TouchableOpacity
                key={header.value}
                activeOpacity={0.7}
                onPress={navigate}
                disabled={!pid}
                style={{ flex }}
              >
                <Text style={[styles.bowlerName, { textAlign: "left" }]}>
                  {raw}
                </Text>
              </TouchableOpacity>
            );
          }

          if (variant === "partnership" && header.value === "player2") {
            return (
              <TouchableOpacity
                key={header.value}
                activeOpacity={0.7}
                onPress={navigate}
                disabled={!pid}
                style={{ flex }}
              >
                <Text style={[styles.bowlerName, { textAlign: "right" }]}>
                  {raw}
                </Text>
              </TouchableOpacity>
            );
          }

          if (variant === "partnership" && header.value === "partnerShipRun") {
            return (
              <Text
                key={header.value}
                style={[styles.partnershipMid, { flex }]}
              >
                {raw}
              </Text>
            );
          }

          if (pidField && pid) {
            return (
              <TouchableOpacity
                key={header.value}
                activeOpacity={0.7}
                onPress={navigate}
                style={{ flex }}
              >
                <Text style={[styles.cell, { textAlign: align }]}>{raw}</Text>
              </TouchableOpacity>
            );
          }

          return (
            <Text
              key={header.value}
              style={[styles.cell, { flex, textAlign: align }]}
              numberOfLines={3}
            >
              {raw}
            </Text>
          );
        })}
      </View>
    );
  };

  if (!tableData.length) return null;

  return (
    <View style={styles.container}>
      {renderHeader()}
      <FlatList
        data={tableData}
        renderItem={renderRow}
        keyExtractor={(row, i) =>
          `${String(row.id ?? "row")}-${i}`
        }
        scrollEnabled={false}
      />
    </View>
  );
};
const styles = StyleSheet.create({
  container: {
    marginHorizontal: 16,
    marginTop: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: SCOREBOARD_THEME.border,
    overflow: "hidden",
    backgroundColor: Colors.white,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: SCOREBOARD_THEME.tableHeaderBg,
    paddingVertical: 9,
    paddingHorizontal: 8,
  },
  headerRowBatterTint: {
    backgroundColor: BATTER_LIKE_HEADER_BG,
  },
  headerText: {
    fontSize: 11,
    fontWeight: "800",
    color: "#475569",
  },
  headerTextBatterTint: {
    color: BATTER_LIKE_HEADER_TEXT,
  },
  row: {
    flexDirection: "row",
    alignItems: "flex-start",
    paddingVertical: 8,
    paddingHorizontal: 6,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: SCOREBOARD_THEME.border,
  },
  cell: {
    fontSize: 12,
    fontWeight: "600",
    color: Colors.text,
  },
  battingStat: {
    fontSize: 13,
    fontWeight: "700",
    color: "#111827",
    paddingTop: 2,
  },
  rowChevron: {
    fontSize: 13,
    color: SCOREBOARD_THEME.muted,
    textAlign: "right",
    fontWeight: "600",
    paddingTop: 2,
  },
  playerCell: {
    justifyContent: "flex-start",
    paddingRight: 4,
  },
  playerName: {
    fontSize: 13,
    fontWeight: "700",
    color: SCOREBOARD_THEME.linkBlue,
  },
  strikerStar: {
    fontSize: 14,
    fontWeight: "900",
    color: SCOREBOARD_THEME.linkBlue,
  },
  dismissalUnder: {
    marginTop: 3,
    fontSize: 10,
    lineHeight: 14,
    color: SCOREBOARD_THEME.muted,
    fontWeight: "500",
  },
  roleSuffix: {
    fontSize: 11,
    fontWeight: "700",
    color: "#111827",
  },
  bowlerName: {
    fontSize: 12,
    fontWeight: "700",
    color: SCOREBOARD_THEME.linkBlue,
  },
  fowName: {
    fontWeight: "700",
    color: SCOREBOARD_THEME.linkBlue,
  },
  wicketsBold: {
    fontWeight: "900",
    color: "#111827",
  },
  partnershipMid: {
    fontSize: 13,
    fontWeight: "800",
    color: "#111827",
    textAlign: "center",
  },
});

