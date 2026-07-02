import { useNavigation } from "@react-navigation/native";
import React, { useCallback } from "react";
import {
  FlatList,
  ListRenderItem,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

/** Header bar (per reference UI). */
const HEADER_BG = "#A7BCE3";
const HEADER_TEXT = "#1A2B4B";
const ROW_EVEN = "#FFFFFF";
const ROW_ODD = "#EEF2FA";
const NAME_BLUE = "#2563EB";
const STATUS_MUTED = "#64748B";
const STAT_TEXT = "#1e293b";

type Row = Record<string, string>;

type TableProps = {
  tableData: Row[];
  captainKey?: string;
  keeperKey?: string;
};

export function MobileBattingScoreTable({
  tableData,
  captainKey,
  keeperKey,
}: TableProps) {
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

  const headerRow = (
    <View style={styles.headerRow}>
      <Text style={[styles.headCell, styles.headBatter]}>Batter</Text>
      <View style={styles.colR}>
        <Text style={[styles.headCell, styles.stat]}>R</Text>
      </View>
      <View style={styles.colStat}>
        <Text style={[styles.headCell, styles.stat]}>B</Text>
      </View>
      <View style={styles.colStat}>
        <Text style={[styles.headCell, styles.stat]}>4s</Text>
      </View>
      <View style={styles.colStat}>
        <Text style={[styles.headCell, styles.stat]}>6s</Text>
      </View>
      <View style={styles.colSr}>
        <Text style={[styles.headCell, styles.srStat]}>SR</Text>
      </View>
    </View>
  );

  const renderRow: ListRenderItem<Row> = ({ item, index }) => {
    const bg = index % 2 === 0 ? ROW_EVEN : ROW_ODD;
    const pid = String(item.playerId ?? "").trim();
    const isCaptain =
      (!!captainKey && captainKey === pid) || String(item.markCaptain ?? "") === "1";
    const isKeeper =
      (!!keeperKey && keeperKey === pid) || String(item.markWk ?? "") === "1";
    const striker = String(item.is_striker ?? "") === "1";

    return (
      <View style={[styles.row, { backgroundColor: bg }]}>
        <TouchableOpacity
          style={styles.colBatter}
          activeOpacity={0.75}
          onPress={() => onPlayerPress(pid, item.batter ?? "")}
          disabled={!pid}
        >
          <Text style={styles.batterName} numberOfLines={2}>
            {item.batter ?? "—"}
            {isCaptain ? <Text style={styles.roleSuffix}> (c)</Text> : null}
            {isKeeper ? <Text style={styles.roleSuffix}> (wk)</Text> : null}
            {striker ? <Text style={styles.strikerMark}> *</Text> : null}
          </Text>
          <Text style={styles.dismissalText} numberOfLines={4}>
            {item.status ?? "—"}
          </Text>
        </TouchableOpacity>
        <View style={styles.colR}>
          <Text style={styles.stat} numberOfLines={1}>
            {item.runs ?? "—"}
          </Text>
        </View>
        <View style={styles.colStat}>
          <Text style={styles.stat} numberOfLines={1}>
            {item.balls ?? "—"}
          </Text>
        </View>
        <View style={styles.colStat}>
          <Text style={styles.stat} numberOfLines={1}>
            {item.fours ?? "—"}
          </Text>
        </View>
        <View style={styles.colStat}>
          <Text style={styles.stat} numberOfLines={1}>
            {item.sixes ?? "—"}
          </Text>
        </View>
        <View style={styles.colSr}>
          <Text style={styles.srStat} numberOfLines={1}>
            {item.strike_rate ?? "—"}
          </Text>
        </View>
      </View>
    );
  };

  return (
    <View style={styles.tableInner}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        nestedScrollEnabled
        bounces={false}
      >
        <View style={styles.tableWide}>
          {headerRow}
          {tableData.length > 0 ? (
            <FlatList
              data={tableData}
              renderItem={renderRow}
              keyExtractor={(row, i) =>
                `${String(row.id ?? "bat")}-${i}`
              }
              scrollEnabled={false}
            />
          ) : (
            <View style={styles.emptyYetToBat}>
              <Text style={styles.emptyYetToBatText}>Yet to bat</Text>
            </View>
          )}
        </View>
      </ScrollView>
    </View>
  );
}

/** Extras / Total bands below batting (light blue stacks). */
export function MobileInningsSummaryBands({
  extrasLine,
  totalLine,
}: {
  extrasLine: string;
  totalLine: string;
}) {
  return (
    <>
      <View style={styles.extrasBand}>
        <Text style={styles.summaryTitle}>Extras</Text>
        <Text style={styles.summaryValue}>{extrasLine}</Text>
      </View>
      <View style={styles.totalBand}>
        <Text style={styles.summaryTitle}>Total</Text>
        <Text style={styles.summaryValueBold}>{totalLine}</Text>
      </View>
    </>
  );
}

/** One card: batting table + Extras + Total (mobile reference layout). */
export function MobileBattingSection({
  tableData,
  captainKey,
  keeperKey,
  extrasLine,
  totalLine,
}: TableProps & { extrasLine: string; totalLine: string }) {
  return (
    <View style={styles.sectionCard}>
      <MobileBattingScoreTable
        tableData={tableData}
        captainKey={captainKey}
        keeperKey={keeperKey}
      />
      <MobileInningsSummaryBands extrasLine={extrasLine} totalLine={totalLine} />
    </View>
  );
}

const styles = StyleSheet.create({
  sectionCard: {
    marginHorizontal: 12,
    marginTop: 8,
    borderRadius: 12,
    overflow: "hidden",
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: "#c7d6ee",
    backgroundColor: ROW_EVEN,
  },
  tableInner: {
    backgroundColor: ROW_EVEN,
  },
  tableWide: {
    minWidth: 452,
    alignSelf: "flex-start",
  },
  emptyYetToBat: {
    paddingVertical: 28,
    paddingHorizontal: 12,
    backgroundColor: ROW_ODD,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: "#e2e8f0",
    alignItems: "center",
    justifyContent: "center",
  },
  emptyYetToBatText: {
    fontSize: 13,
    fontWeight: "600",
    color: STATUS_MUTED,
    textAlign: "center",
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "nowrap",
    backgroundColor: HEADER_BG,
    paddingVertical: 10,
    paddingHorizontal: 8,
  },
  headCell: {
    fontSize: 11,
    fontWeight: "800",
    color: HEADER_TEXT,
  },
  headBatter: {
    width: 168,
    minWidth: 168,
    flexShrink: 0,
    paddingRight: 8,
    textAlign: "left",
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "nowrap",
    paddingVertical: 10,
    paddingHorizontal: 8,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: "#e2e8f0",
  },
  colBatter: {
    width: 168,
    minWidth: 168,
    flexShrink: 0,
    paddingRight: 8,
  },
  /** Fixed-width stat cells so R/B/4s/6s/SR never overlap (scroll horizontally if needed). */
  colR: {
    width: 46,
    minWidth: 46,
    flexShrink: 0,
    alignItems: "center",
    justifyContent: "center",
  },
  colStat: {
    width: 48,
    minWidth: 48,
    flexShrink: 0,
    alignItems: "center",
    justifyContent: "center",
  },
  colSr: {
    width: 72,
    minWidth: 72,
    flexShrink: 0,
    alignItems: "center",
    justifyContent: "center",
  },
  batterName: {
    fontSize: 13,
    fontWeight: "600",
    color: NAME_BLUE,
    lineHeight: 17,
  },
  roleSuffix: {
    fontSize: 12,
    fontWeight: "600",
    color: STAT_TEXT,
  },
  strikerMark: {
    fontSize: 13,
    fontWeight: "900",
    color: NAME_BLUE,
  },
  dismissalText: {
    marginTop: 3,
    fontSize: 10,
    lineHeight: 14,
    color: STATUS_MUTED,
    fontWeight: "500",
  },
  stat: {
    fontSize: 12,
    fontWeight: "700",
    color: STAT_TEXT,
    textAlign: "center",
  },
  srStat: {
    fontSize: 12,
    fontWeight: "700",
    color: STAT_TEXT,
    textAlign: "center",
  },
  extrasBand: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "#D6E3F8",
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: "#c7d6ee",
  },
  totalBand: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "#C5D8F5",
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: "#b8c9e8",
  },
  summaryTitle: {
    fontSize: 13,
    fontWeight: "800",
    color: "#0f172a",
  },
  summaryValue: {
    flex: 1,
    marginLeft: 12,
    fontSize: 12,
    fontWeight: "600",
    color: "#1e293b",
    textAlign: "right",
  },
  summaryValueBold: {
    flex: 1,
    marginLeft: 12,
    fontSize: 14,
    fontWeight: "800",
    color: "#0f172a",
    textAlign: "right",
  },
});
