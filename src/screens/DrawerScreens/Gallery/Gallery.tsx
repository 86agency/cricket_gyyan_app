import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  ListRenderItem,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Colors } from "../../../Theme/colors";
import type { GalleryPhotoDto } from "../../../redux/photosNewsVideos/photosNewsVideosApi";
import { useGetGalleryPhotosQuery } from "../../../redux/photosNewsVideos/photosNewsVideosApi";
import GalleryImageCard from "./components/GalleryImageCard";
import type { GalleryPhotoDetail } from "./GalleryDetail";

const PAGE_SIZE = 10;

function mapDtoToDetail(p: GalleryPhotoDto): GalleryPhotoDetail {
  const raw = p as GalleryPhotoDto & { image_url?: string };
  return {
    _id: p._id,
    caption: p.caption,
    image_url: (p.imageUrl ?? raw.image_url)?.trim() || undefined,
  };
}


const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  centered: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
  },
  listContent: {
    paddingHorizontal: 16,
    paddingBottom: 24,
    flexGrow: 1,
  },
  header: {
    paddingTop: 8,
    marginBottom: 16,
  },
  title: {
    fontSize: 26,
    fontWeight: "800",
    color: Colors.text,
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 15,
    lineHeight: 22,
    color: Colors.textMuted,
  },
  errorText: {
    fontSize: 15,
    color: Colors.textMuted,
    textAlign: "center",
  },
  emptyText: {
    fontSize: 15,
    color: Colors.textMuted,
    textAlign: "center",
    paddingVertical: 24,
  },
  inlineLoader: {
    paddingVertical: 48,
    alignItems: "center",
  },
  pagination: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 8,
    marginBottom: 8,
    paddingVertical: 12,
    gap: 8,
  },
  pageBtn: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: Colors.primary,
    minWidth: 96,
    alignItems: "center",
  },
  pageBtnPressed: {
    opacity: 0.88,
  },
  pageBtnDisabled: {
    backgroundColor: Colors.chipInactiveBg,
  },
  pageBtnText: {
    fontSize: 14,
    fontWeight: "700",
    color: Colors.white,
  },
  pageBtnTextDisabled: {
    color: Colors.textMuted,
  },
  pageMeta: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    minHeight: 44,
  },
  pageInfo: {
    fontSize: 14,
    fontWeight: "700",
    color: Colors.text,
    textAlign: "center",
  },
  rangeInfo: {
    fontSize: 12,
    color: Colors.textMuted,
    marginTop: 4,
    textAlign: "center",
  },
});
const Gallery = () => {
  const [page, setPage] = useState(1);
  const { data, isLoading, isError, isFetching } = useGetGalleryPhotosQuery({
    page,
    limit: PAGE_SIZE,
  });
  const lastMeta = useRef({ totalPages: 1, total: 0 });
  useEffect(() => {
    if (data != null) {
      lastMeta.current = {
        totalPages: Math.max(1, data.totalPages),
        total: data.total,
      };
    }
  }, [data]);

  const photoList = useMemo<GalleryPhotoDetail[]>(() => {
    return (data?.photos ?? []).map(mapDtoToDetail);
  }, [data?.photos]);

  const totalPages = data?.totalPages ?? lastMeta.current.totalPages;
  const total = data?.total ?? lastMeta.current.total;
  const canPrev = page > 1 && !isFetching;
  const canNext = page < totalPages && !isFetching;

  const rangeLabel = useMemo(() => {
    if (total === 0) return null;
    const start = (page - 1) * PAGE_SIZE + 1;
    const end = Math.min(page * PAGE_SIZE, total);
    return `${start}–${end} of ${total}`;
  }, [page, total]);

  const renderItem: ListRenderItem<GalleryPhotoDetail> = useCallback(
    ({ item }) => <GalleryImageCard item={item} />,
    [],
  );

  const ListHeader = useMemo(
    () => (
      <View style={styles.header}>
        <Text style={styles.title}>Cricket Gallery</Text>
        <Text style={styles.subtitle}>
          A curated collection of stunning cricket photography capturing the
          essence of the game
        </Text>
      </View>
    ),
    [],
  );

  const ListFooter = useMemo(
    () => (
      <View style={styles.pagination}>
        <Pressable
          onPress={() => setPage((p) => Math.max(1, p - 1))}
          disabled={!canPrev}
          style={({ pressed }) => [
            styles.pageBtn,
            !canPrev && styles.pageBtnDisabled,
            pressed && canPrev && styles.pageBtnPressed,
          ]}
        >
          <Text style={[styles.pageBtnText, !canPrev && styles.pageBtnTextDisabled]}>
            Previous
          </Text>
        </Pressable>
        <View style={styles.pageMeta}>
          {isFetching ? (
            <ActivityIndicator size="small" color={Colors.primary} />
          ) : null}
          <Text style={styles.pageInfo}>
            Page {page} of {totalPages}
          </Text>
          {rangeLabel ? (
            <Text style={styles.rangeInfo}>{rangeLabel}</Text>
          ) : null}
        </View>
        <Pressable
          onPress={() => setPage((p) => p + 1)}
          disabled={!canNext}
          style={({ pressed }) => [
            styles.pageBtn,
            !canNext && styles.pageBtnDisabled,
            pressed && canNext && styles.pageBtnPressed,
          ]}
        >
          <Text style={[styles.pageBtnText, !canNext && styles.pageBtnTextDisabled]}>
            Next
          </Text>
        </Pressable>
      </View>
    ),
    [canPrev, canNext, isFetching, page, totalPages, rangeLabel],
  );

  if (isLoading && !data) {
    return (
      <SafeAreaView style={styles.safe} edges={["bottom", "left", "right"]}>
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={Colors.primary} />
        </View>
      </SafeAreaView>
    );
  }

  if (isError) {
    return (
      <SafeAreaView style={styles.safe} edges={["bottom", "left", "right"]}>
        <View style={styles.centered}>
          <Text style={styles.errorText}>Could not load gallery.</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe} edges={["bottom", "left", "right"]}>
      <FlatList
        data={photoList}
        keyExtractor={(item) => item._id}
        renderItem={renderItem}
        ListHeaderComponent={ListHeader}
        ListFooterComponent={ListFooter}
        ListEmptyComponent={
          isFetching ? (
            <View style={styles.inlineLoader}>
              <ActivityIndicator size="large" color={Colors.primary} />
            </View>
          ) : (
            <Text style={styles.emptyText}>No photos available.</Text>
          )
        }
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.listContent}
      />
    </SafeAreaView>
  );
};

export default Gallery;
