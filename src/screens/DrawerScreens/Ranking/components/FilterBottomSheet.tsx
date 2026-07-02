import React, { useMemo } from "react";
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import MaterialCommunityIcons from "react-native-vector-icons/MaterialCommunityIcons";
import { Colors } from "../../../../Theme/colors";

export type RankingGender = "male" | "female";
export type RankingFormatChip = "ODI" | "T20" | "TEST";
export type RankingTab =
  | "Batting"
  | "Bowling"
  | "All Rounder"
  | "Teams";

const FORMAT_CHIPS_ALL: RankingFormatChip[] = ["ODI", "T20", "TEST"];

const TAB_ROWS: { tab: RankingTab; labelMale: string; labelFemale: string }[] =
  [
    {
      tab: "Batting",
      labelMale: "Men's Batting Rankings",
      labelFemale: "Women's Batting Rankings",
    },
    {
      tab: "Bowling",
      labelMale: "Men's Bowling Rankings",
      labelFemale: "Women's Bowling Rankings",
    },
    {
      tab: "All Rounder",
      labelMale: "Men's All-Rounder Rankings",
      labelFemale: "Women's All-Rounder Rankings",
    },
    {
      tab: "Teams",
      labelMale: "Men's Team Rankings",
      labelFemale: "Women's Team Rankings",
    },
  ];

type Props = {
  visible: boolean;
  onClose: () => void;
  gender: RankingGender;
  activeFormat: RankingFormatChip;
  activeTab: RankingTab;
  onChangeFormat: (format: RankingFormatChip) => void;
  onChangeTab: (tab: RankingTab) => void;
};


const styles = StyleSheet.create({
  root: {
    flex: 1,
    justifyContent: "flex-end",
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: Colors.sheetBackdrop,
  },
  sheet: {
    backgroundColor: Colors.background,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    paddingHorizontal: 20,
    paddingTop: 16,
    maxHeight: "72%",
  },
  sheetHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 8,
  },
  sheetTitle: {
    fontSize: 20,
    fontWeight: "700",
    color: Colors.text,
  },
  closeBtn: {
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
  },
  sectionLabel: {
    fontSize: 13,
    fontWeight: "600",
    color: Colors.textMuted,
    marginBottom: 10,
    textTransform: "uppercase",
    letterSpacing: 0.4,
  },
  sectionLabelSpaced: {
    marginTop: 8,
  },
  chipRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
    marginBottom: 4,
  },
  chip: {
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 22,
    backgroundColor: Colors.background,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  chipOn: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  chipTxt: {
    fontSize: 15,
    fontWeight: "600",
    color: Colors.text,
  },
  chipTxtOn: {
    color: Colors.white,
  },
  listScroll: {
    maxHeight: 320,
  },
  optionRow: {
    paddingVertical: 14,
    paddingRight: 8,
  },
  optionText: {
    fontSize: 16,
    fontWeight: "500",
    color: Colors.textLight,
  },
  optionTextSelected: {
    color: Colors.primary,
    fontWeight: "700",
  },
});
const FilterBottomSheet = ({
  visible,
  onClose,
  gender,
  activeFormat,
  activeTab,
  onChangeFormat,
  onChangeTab,
}: Props) => {
  const insets = useSafeAreaInsets();

  const formatChips = useMemo((): RankingFormatChip[] => {
    if (gender === "female") {
      return FORMAT_CHIPS_ALL.filter((f) => f !== "TEST");
    }
    return FORMAT_CHIPS_ALL;
  }, [gender]);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={styles.root}>
        <Pressable style={styles.backdrop} onPress={onClose} />
        <View
          style={[
            styles.sheet,
            { paddingBottom: Math.max(insets.bottom, 16) },
          ]}
        >
          <View style={styles.sheetHeader}>
            <Text style={styles.sheetTitle}>Select The Ranking</Text>
            <Pressable
              onPress={onClose}
              style={styles.closeBtn}
              hitSlop={12}
              accessibilityRole="button"
              accessibilityLabel="Close filters"
            >
              <MaterialCommunityIcons
                name="close"
                size={26}
                color={Colors.text}
              />
            </Pressable>
          </View>

          <Text style={styles.sectionLabel}>Format</Text>
          <View style={styles.chipRow}>
            {formatChips.map((fmt) => {
              const selected = fmt === activeFormat;
              return (
                <Pressable
                  key={fmt}
                  onPress={() => onChangeFormat(fmt)}
                  style={[styles.chip, selected && styles.chipOn]}
                  hitSlop={4}
                >
                  <Text
                    style={[styles.chipTxt, selected && styles.chipTxtOn]}
                  >
                    {fmt}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <Text style={[styles.sectionLabel, styles.sectionLabelSpaced]}>
            Category
          </Text>
          <ScrollView
            style={styles.listScroll}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          >
            {TAB_ROWS.map((row) => {
              const label =
                gender === "female" ? row.labelFemale : row.labelMale;
              const selected = row.tab === activeTab;
              return (
                <Pressable
                  key={row.tab}
                  onPress={() => {
                    onChangeTab(row.tab);
                    onClose();
                  }}
                  style={styles.optionRow}
                  hitSlop={4}
                >
                  <Text
                    style={[
                      styles.optionText,
                      selected && styles.optionTextSelected,
                    ]}
                  >
                    {label}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
};

export default FilterBottomSheet;
