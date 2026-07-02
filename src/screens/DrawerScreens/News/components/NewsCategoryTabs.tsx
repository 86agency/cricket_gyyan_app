import React, { useMemo } from "react";
import {
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { Colors } from "../../../../Theme/colors";

export type NewsTab = { id: string; label: string };

type Props = {
  tabs: NewsTab[];
  activeId: string;
  onChange: (id: string) => void;
};


const styles = StyleSheet.create({
  wrap: {
    marginBottom: 16,
  },
  listContent: {
    paddingRight: 8,
    flexGrow: 0,
  },
  chip: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 22,
    marginRight: 8,
    borderWidth: 1,
  },
  chipActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  chipInactive: {
    backgroundColor: Colors.white,
    borderColor: Colors.border,
  },
  chipText: {
    fontSize: 13,
    fontWeight: "600",
  },
  chipTextActive: {
    color: Colors.white,
  },
  chipTextInactive: {
    color: Colors.text,
  },
});
const NewsCategoryTabs = ({ tabs, activeId, onChange }: Props) => {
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
              style={[
                styles.chip,
                active ? styles.chipActive : styles.chipInactive,
              ]}
            >
              <Text
                style={[
                  styles.chipText,
                  active ? styles.chipTextActive : styles.chipTextInactive,
                ]}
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

export default NewsCategoryTabs;
