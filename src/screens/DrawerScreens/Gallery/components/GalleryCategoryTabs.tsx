import React, { useMemo } from "react";
import {
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { Colors } from "../../../../Theme/colors";

export type GalleryTab = { id: string; label: string };

type Props = {
  tabs: GalleryTab[];
  activeId: string;
  onChange: (id: string) => void;
};


const styles = StyleSheet.create({
  wrap: {
    marginBottom: 16,
  },
  listContent: {
    paddingRight: 8,
    alignItems: "flex-start",
  },
  tabOuter: {
    marginRight: 10,
  },
  tabPill: {
    paddingHorizontal: 18,
    paddingTop: 10,
    paddingBottom: 8,
    borderRadius: 22,
    minWidth: 88,
    alignItems: "center",
  },
  tabPillInactive: {
    backgroundColor: Colors.chipInactiveBg,
  },
  tabPillActive: {
    backgroundColor: Colors.chipInactiveBg,
  },
  tabLabel: {
    fontSize: 15,
    fontWeight: "600",
  },
  tabLabelInactive: {
    color: Colors.text,
  },
  tabLabelActive: {
    color: Colors.featuredBadge,
  },
  underline: {
    marginTop: 6,
    height: 3,
    width: "100%",
    borderRadius: 2,
  },
  underlineActive: {
    backgroundColor: Colors.featuredBadge,
  },
  underlineInactive: {
    backgroundColor: "transparent",
  },
});
const GalleryCategoryTabs = ({ tabs, activeId, onChange }: Props) => {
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
              style={styles.tabOuter}
            >
              <View
                style={[
                  styles.tabPill,
                  active ? styles.tabPillActive : styles.tabPillInactive,
                ]}
              >
                <Text
                  style={[
                    styles.tabLabel,
                    active ? styles.tabLabelActive : styles.tabLabelInactive,
                  ]}
                  numberOfLines={1}
                >
                  {item.label}
                </Text>
                <View
                  style={[
                    styles.underline,
                    active ? styles.underlineActive : styles.underlineInactive,
                  ]}
                />
              </View>
            </Pressable>
          );
        }}
      />
    </View>
  );
};

export default GalleryCategoryTabs;
