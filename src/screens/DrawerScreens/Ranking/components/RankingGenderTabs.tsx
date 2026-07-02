import React, { useMemo } from "react";
import { FlatList, Pressable, StyleSheet, Text, View } from "react-native";
import { Colors } from "../../../../Theme/colors";

export type GenderTab = { id: string; label: string };

type Props = {
  tabs: GenderTab[];
  activeId: string;
  onChange: (id: string) => void;
};


const styles = StyleSheet.create({
  wrap: {
    marginBottom: 16,
  },
  listContent: {
    paddingRight: 8,
  },
  chip: {
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 22,
    marginRight: 10,
  },
  chipActive: {
    backgroundColor: Colors.primary,
  },
  chipInactive: {
    backgroundColor: Colors.background,
    borderWidth: 1,
    borderColor: Colors.primary,
  },
  chipText: {
    fontSize: 14,
    fontWeight: "600",
  },
  chipTextActive: {
    color: Colors.white,
  },
  chipTextInactive: {
    color: Colors.primary,
  },
});
const RankingGenderTabs = ({ tabs, activeId, onChange }: Props) => {
  return (
    <View style={styles.wrap}>
      <FlatList
        horizontal
        data={tabs}
        keyExtractor={(item) => item.id}
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.listContent}
        renderItem={({ item }) => {
          const active = item.id === activeId;
          return (
            <Pressable
              onPress={() => onChange(item.id)}
              style={[styles.chip, active ? styles.chipActive : styles.chipInactive]}
            >
              <Text
                style={[styles.chipText, active ? styles.chipTextActive : styles.chipTextInactive]}
                numberOfLines={1}
              >
                {item.label}
              </Text>
            </Pressable>
          );
        }}
      />
    </View>
  );
};

export default RankingGenderTabs;
