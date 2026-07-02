import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Alert,
  FlatList,
  LayoutChangeEvent,
  NativeScrollEvent,
  NativeSyntheticEvent,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from "react-native";
import MaterialCommunityIcons from "react-native-vector-icons/MaterialCommunityIcons";
import Svg, { Defs, RadialGradient, Rect, Stop } from "react-native-svg";
import Animated, {
  interpolateColor,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from "react-native-reanimated";
import { Colors } from "../../../../Theme/colors";

type LoopCardBase = {
  id: string;
  variant: "blue" | "green" | "newsletter";
  icon: string;
  title: string;
  body: string;
};

const LOOP_CARDS: LoopCardBase[] = [
  {
    id: "follow",
    variant: "blue",
    icon: "heart-outline",
    title: "Follow your team",
    body: "Pick India, MI, RCB, or any side. We'll surface their matches and stories first.",
  },
  {
    id: "alerts",
    variant: "green",
    icon: "bell-outline",
    title: "Score & wicket alerts",
    body:
      "Customisable push and email pings — toss, line-ups, wickets, milestones, results.",
  },
  {
    id: "newsletter",
    variant: "newsletter",
    icon: "email-outline",
    title: "Daily Pulse newsletter",
    body: "The one cricket email worth opening. Sharp, short, every morning at 7am IST.",
  },
];

const CARD_GAP = 14;

function MintPaginationDot({ active }: { active: boolean }) {
  const progress = useSharedValue(active ? 1 : 0);

  useEffect(() => {
    progress.value = withSpring(active ? 1 : 0, {
      damping: 16,
      stiffness: 260,
      mass: 0.35,
    });
  }, [active]);

  const style = useAnimatedStyle(() => ({
    width: 7 + progress.value * 17,
    opacity: 0.38 + progress.value * 0.62,
    backgroundColor: interpolateColor(
      progress.value,
      [0, 1],
      ["rgba(0,255,136,0.35)", Colors.homeMarketingMint],
    ),
  }));

  return (
    <Animated.View
      style={[styles.dotTrack, style]}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    />
  );
}

const styles = StyleSheet.create({
  bleed: {
    marginHorizontal: -16,
    paddingHorizontal: 16,
    paddingTop: 26,
    paddingBottom: 28,
    marginBottom: 8,
    backgroundColor: Colors.homeMarketingDeep,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: Colors.homeMarketingGlow,
    overflow: "visible",
  },
  glowSvg: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: 200,
    pointerEvents: "none",
  },
  eyebrowRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 10,
  },
  eyebrowDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: Colors.homeMarketingMint,
    marginRight: 8,
    shadowColor: Colors.homeMarketingMint,
    shadowOpacity: 0.65,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 0 },
    elevation: 4,
  },
  eyebrow: {
    fontSize: 11,
    fontWeight: "800",
    letterSpacing: 1.4,
    color: Colors.homeMarketingMint,
  },
  headline: {
    textAlign: "center",
    fontSize: 24,
    fontWeight: "800",
    color: Colors.white,
    lineHeight: 30,
    marginBottom: 10,
    textShadowColor: "rgba(0,0,0,0.45)",
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 12,
  },
  sub: {
    textAlign: "center",
    fontSize: 15,
    lineHeight: 22,
    color: "rgba(226,232,240,0.78)",
    fontWeight: "500",
    marginBottom: 20,
    paddingHorizontal: 4,
  },
  list: {
    flexGrow: 0,
  },
  cardShell: {
    marginRight: CARD_GAP,
  },
  card: {
    borderRadius: 18,
    padding: 20,
    borderWidth: StyleSheet.hairlineWidth,
    ...Platform.select({
      ios: {
        shadowColor: Colors.homeMarketingMint,
        shadowOpacity: 0.22,
        shadowRadius: 18,
        shadowOffset: { width: 0, height: 10 },
      },
      android: {
        elevation: 14,
      },
      default: {},
    }),
  },
  cardBlue: {
    backgroundColor: "#0c1929",
    borderColor: "rgba(59,130,246,0.35)",
  },
  cardGreen: {
    backgroundColor: "#0a1f14",
    borderColor: "rgba(0,255,136,0.35)",
  },
  cardNewsletter: {
    backgroundColor: "#060d16",
    borderColor: "rgba(148,163,184,0.22)",
  },
  cardGreenFocused: {
    borderWidth: 1.5,
    borderColor: Colors.homeMarketingMintMuted,
    shadowOpacity: 0.38,
    shadowRadius: 22,
  },
  iconTile: {
    width: 48,
    height: 48,
    borderRadius: 12,
    backgroundColor: "rgba(0,0,0,0.42)",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: "rgba(255,255,255,0.08)",
  },
  cardTitle: {
    fontSize: 19,
    fontWeight: "800",
    color: Colors.white,
    marginBottom: 10,
  },
  cardBody: {
    fontSize: 15,
    lineHeight: 22,
    color: "rgba(226,232,240,0.82)",
    fontWeight: "500",
    marginBottom: 18,
  },
  ctaRow: {
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 12,
    backgroundColor: "rgba(0,0,0,0.5)",
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: "rgba(255,255,255,0.12)",
  },
  ctaText: {
    fontSize: 14,
    fontWeight: "700",
    color: Colors.white,
  },
  input: {
    marginTop: 4,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "rgba(0,255,136,0.2)",
    backgroundColor: "#070d16",
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    color: Colors.white,
  },
  subscribeBtn: {
    marginTop: 12,
    borderRadius: 12,
    backgroundColor: Colors.homeMarketingMint,
    paddingVertical: 14,
    alignItems: "center",
    ...Platform.select({
      ios: {
        shadowColor: Colors.homeMarketingMint,
        shadowOpacity: 0.45,
        shadowRadius: 12,
        shadowOffset: { width: 0, height: 6 },
      },
      android: { elevation: 6 },
      default: {},
    }),
  },
  subscribeBtnText: {
    fontSize: 16,
    fontWeight: "800",
    color: Colors.black,
  },
  pressed: {
    opacity: 0.88,
  },
  dotsRow: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 10,
    marginTop: 18,
    paddingBottom: 2,
  },
  dotTrack: {
    height: 8,
    borderRadius: 4,
  },
  dotHit: {
    paddingHorizontal: 4,
    paddingVertical: 8,
  },
});

/** “Stay in the loop” — cricketgyan.com-style dark strip, snap carousel + mint dot pagination. */
const HomeStayLoopSection = () => {
  const { width: screenW } = useWindowDimensions();
  const cardWidth = useMemo(() => Math.min(320, Math.round(screenW * 0.88)), [screenW]);
  const snapInterval = cardWidth + CARD_GAP;
  const gradId = useRef(`stayGlow_${Math.random().toString(36).slice(2, 11)}`).current;

  const [email, setEmail] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const listRef = useRef<FlatList<LoopCardBase>>(null);

  const onSubscribe = useCallback(() => {
    const trimmed = email.trim();
    if (!trimmed) {
      Alert.alert("Email required", "Please enter your email address.");
      return;
    }
    Alert.alert("Thanks", "We’ll wire newsletter signup to your API soon.");
    setEmail("");
  }, [email]);

  const onScrollOffset = useCallback(
    (e: NativeSyntheticEvent<NativeScrollEvent>) => {
      const x = e.nativeEvent.contentOffset.x;
      const idx = Math.round(x / snapInterval);
      const clamped = Math.min(Math.max(0, idx), LOOP_CARDS.length - 1);
      setActiveIndex((prev) => (prev === clamped ? prev : clamped));
    },
    [snapInterval],
  );

  const scrollToIndex = useCallback(
    (index: number) => {
      listRef.current?.scrollToOffset({
        offset: index * snapInterval,
        animated: true,
      });
      setActiveIndex(index);
    },
    [snapInterval],
  );

  const getItemLayout = useCallback(
    (_: ArrayLike<LoopCardBase> | null | undefined, index: number) => ({
      length: snapInterval,
      offset: snapInterval * index,
      index,
    }),
    [snapInterval],
  );

  const renderCard = useCallback(
    ({ item: c, index }: { item: LoopCardBase; index: number }) => {
      const focused = index === activeIndex;
      return (
        <View style={[styles.cardShell, { width: cardWidth }]}>
          <View
            style={[
              styles.card,
              c.variant === "blue" && styles.cardBlue,
              c.variant === "green" && styles.cardGreen,
              c.variant === "newsletter" && styles.cardNewsletter,
              c.variant === "green" && focused && styles.cardGreenFocused,
            ]}
          >
            <View style={styles.iconTile}>
              <MaterialCommunityIcons
                name={c.icon as "heart-outline" | "bell-outline" | "email-outline"}
                size={26}
                color={
                  c.variant === "green"
                    ? "#fbbf24"
                    : c.variant === "newsletter"
                      ? Colors.newsTagSocial
                      : "#fb7185"
                }
              />
            </View>
            <Text style={styles.cardTitle}>{c.title}</Text>
            <Text style={styles.cardBody}>{c.body}</Text>

            {c.variant === "newsletter" ? (
              <>
                <TextInput
                  style={styles.input}
                  placeholder="you@email.com"
                  placeholderTextColor="rgba(148,163,184,0.85)"
                  value={email}
                  onChangeText={setEmail}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoCorrect={false}
                />
                <Pressable
                  onPress={onSubscribe}
                  style={({ pressed }) => [styles.subscribeBtn, pressed && styles.pressed]}
                  accessibilityRole="button"
                  accessibilityLabel="Subscribe free"
                >
                  <Text style={styles.subscribeBtnText}>Subscribe free</Text>
                </Pressable>
              </>
            ) : (
              <Pressable
                style={({ pressed }) => [styles.ctaRow, pressed && styles.pressed]}
                accessibilityRole="button"
                accessibilityLabel={c.id === "follow" ? "Choose teams" : "Enable alerts"}
              >
                <Text style={styles.ctaText}>
                  {c.id === "follow" ? "Choose teams" : "Enable alerts"}
                </Text>
                <Text style={[styles.ctaText, { marginLeft: 4 }]}>→</Text>
              </Pressable>
            )}
          </View>
        </View>
      );
    },
    [activeIndex, cardWidth, email, onSubscribe],
  );

  const keyExtractor = useCallback((c: LoopCardBase) => c.id, []);

  return (
    <View style={styles.bleed}>
      <Svg
        width={screenW}
        height={200}
        style={styles.glowSvg}
        pointerEvents="none"
      >
        <Defs>
          <RadialGradient id={gradId} cx="50%" cy="14%" rx="72%" ry="58%" fx="50%" fy="12%">
            <Stop offset="0%" stopColor={Colors.homeMarketingMint} stopOpacity="0.32" />
            <Stop offset="45%" stopColor={Colors.homeMarketingDeep} stopOpacity="0.06" />
            <Stop offset="100%" stopColor={Colors.homeMarketingDeep} stopOpacity="0" />
          </RadialGradient>
        </Defs>
        <Rect width="100%" height="100%" fill={`url(#${gradId})`} />
      </Svg>

      <View style={styles.eyebrowRow}>
        <View style={styles.eyebrowDot} />
        <Text style={styles.eyebrow}>STAY IN THE LOOP</Text>
      </View>
      <Text style={styles.headline}>One tap. Every match. Zero noise.</Text>
      <Text style={styles.sub}>
        Follow your team for line-ups, toss, wicket alerts and highlights — delivered the moment they
        happen.
      </Text>

      <FlatList
        ref={listRef}
        data={LOOP_CARDS}
        keyExtractor={keyExtractor}
        renderItem={renderCard}
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.list}
        snapToInterval={snapInterval}
        snapToAlignment="start"
        decelerationRate="fast"
        disableIntervalMomentum
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingBottom: 2 }}
        scrollEventThrottle={16}
        onScroll={onScrollOffset}
        onMomentumScrollEnd={onScrollOffset}
        onScrollToIndexFailed={(info) => {
          setTimeout(
            () =>
              listRef.current?.scrollToOffset({
                offset: info.averageItemLength * info.index,
                animated: true,
              }),
            120,
          );
        }}
      />

      <View style={styles.dotsRow}>
        {LOOP_CARDS.map((_, i) => (
          <Pressable
            key={LOOP_CARDS[i].id}
            onPress={() => scrollToIndex(i)}
            style={styles.dotHit}
            accessibilityRole="button"
            accessibilityLabel={`Card ${i + 1} of ${LOOP_CARDS.length}`}
          >
            <MintPaginationDot active={i === activeIndex} />
          </Pressable>
        ))}
      </View>
    </View>
  );
};

export default HomeStayLoopSection;
