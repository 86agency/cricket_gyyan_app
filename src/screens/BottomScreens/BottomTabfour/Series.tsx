import React, { useMemo, useState } from "react";
import { SectionList, StyleSheet, Text, View } from "react-native";
import { Colors } from "../../../Theme/colors";
import SeriesCard from "./SeriesCard";
import SeriesChipBar from "./SeriesChipBar";
import SeriesDownloadSection from "./SeriesDownloadSection";
import {
  SERIES_BY_CHIP,
  SERIES_CHIPS,
  type SeriesChipId,
} from "./seriesScreenData";


const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: Colors.screenMuted,
  },
  list: {
    flex: 1,
  },
  listContent: {
    paddingHorizontal: 16,
    paddingBottom: 8,
  },
  headerBlock: {
    paddingTop: 4,
    marginBottom: 8,
  },
  pageTitle: {
    fontSize: 20,
    fontWeight: "800",
    color: Colors.primary,
    marginBottom: 8,
  },
  pageSubtitle: {
    fontSize: 13,
    lineHeight: 19,
    color: Colors.textMuted,
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: "800",
    color: Colors.primary,
    marginBottom: 10,
    marginTop: 4,
  },
  empty: {
    textAlign: "center",
    color: Colors.textMuted,
    paddingVertical: 24,
    fontWeight: "600",
  },
});
const Series = () => {
  const [chipId, setChipId] = useState<SeriesChipId>("current");

  const content = SERIES_BY_CHIP[chipId];

  const sections = useMemo(
    () =>
      content.sections.map((s) => ({
        title: s.title,
        data: s.data,
      })),
    [content.sections],
  );

  return (
    <View style={styles.screen}>
      <SectionList
        style={styles.list}
        sections={sections}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => <SeriesCard row={item} />}
        renderSectionHeader={({ section: { title } }) => (
          <Text style={styles.sectionTitle}>{title}</Text>
        )}
        stickySectionHeadersEnabled={false}
        ListHeaderComponent={
          <View style={styles.headerBlock}>
            <Text style={styles.pageTitle}>Domestic & International Series</Text>
            <Text style={styles.pageSubtitle}>
              Watch match highlights, epic moments, player interviews, and analysis
              from the world of cricket.
            </Text>
            <SeriesChipBar
              chips={SERIES_CHIPS}
              selectedId={chipId}
              onSelect={setChipId}
            />
          </View>
        }
        ListFooterComponent={<SeriesDownloadSection items={content.downloads} />}
        contentContainerStyle={styles.listContent}
        SectionSeparatorComponent={() => <View style={{ height: 4 }} />}
        ListEmptyComponent={
          <Text style={styles.empty}>No series in this category yet.</Text>
        }
      />
    </View>
  );
};

export default Series;
