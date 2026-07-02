import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import MaterialCommunityIcons from "react-native-vector-icons/MaterialCommunityIcons";
import { Colors } from "../../../../Theme/colors";
import RankingGenderTabs, { GenderTab } from "./RankingGenderTabs";

type Props = {
  pageTitle: string;
  genderTabs: GenderTab[];
  gender: string;
  onGenderChange: (id: string) => void;
  onOpenFilter: () => void;
};

const RankingListHeader = ({
  pageTitle,
  genderTabs,
  gender,
  onGenderChange,
  onOpenFilter,
}: Props) => (
  <View style={styles.header}>
    <View style={styles.titleRow}>
      <Text style={styles.pageTitle}>{pageTitle}</Text>
      <Pressable
        style={styles.filterBtn}
        onPress={onOpenFilter}
        hitSlop={8}
      >
        <MaterialCommunityIcons
          name="filter-variant"
          size={22}
          color={Colors.white}
        />
      </Pressable>
    </View>
    <RankingGenderTabs
      tabs={genderTabs}
      activeId={gender}
      onChange={onGenderChange}
    />
  </View>
);

export default RankingListHeader;

const styles = StyleSheet.create({
  header: {
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 12,
  },
  titleRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 16,
  },
  pageTitle: {
    flex: 1,
    fontSize: 22,
    fontWeight: "800",
    color: Colors.text,
    paddingRight: 12,
  },
  filterBtn: {
    width: 44,
    height: 44,
    borderRadius: 8,
    backgroundColor: Colors.primary,
    alignItems: "center",
    justifyContent: "center",
  },
});
