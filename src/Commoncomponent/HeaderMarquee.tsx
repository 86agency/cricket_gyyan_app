import React, { useEffect, useId, useMemo, useRef, useState } from "react";
import { Animated, Easing, StyleSheet, Text, View } from "react-native";
import Svg, { Defs, LinearGradient, Rect, Stop } from "react-native-svg";
import { useGetMixedMatchesQuery } from "../redux/match/matchApi";
import { Colors } from "../Theme/colors";
import type { LiveMatch } from "../screens/BottomScreens/Home/components/LiveMatchCard";
import { mapMixedMatchToLiveMatch } from "../screens/BottomScreens/Home/mapMixedMatchToLiveMatch";

const SEP = "     •     ";

function fixRunsGrammar(msg: string): string {
  return msg.replace(/\b1\s+runs\b/gi, "1 run");
}

function matchRowId(row: Record<string, unknown>, index: number): string {
  return String(row.key ?? row._id ?? row.id ?? `idx-${index}`);
}

function resultMessageForRow(row: Record<string, unknown>, index: number): string | undefined {
  const raw = row.result;
  if (!raw || typeof raw !== "object") return undefined;
  const rawMsg = String((raw as Record<string, unknown>).msg ?? "").trim();
  if (!rawMsg) return undefined;
  const mapped = mapMixedMatchToLiveMatch(row, index).resultMsg;
  return fixRunsGrammar(mapped?.trim() || rawMsg);
}

function rowIsLivePlay(rec: Record<string, unknown>, index: number): boolean {
  if (rec.live === true) return true;
  return mapMixedMatchToLiveMatch(rec, index).live;
}

function teamTickerLabel(side: LiveMatch["teamA"]): string {
  const c = side.code?.trim();
  if (c) return c;
  const s = side.short?.trim();
  if (s) return s;
  const n = side.name?.trim();
  if (n) return n.length > 16 ? `${n.slice(0, 14)}…` : n;
  return "—";
}

/** Live-only ticker: team name/code + runs vs other side (ignores `result.msg` prose). */
function liveTeamRunTickerLine(rec: Record<string, unknown>, index: number): string {
  if (!rowIsLivePlay(rec, index)) return "";
  const mapped = mapMixedMatchToLiveMatch(rec, index);
  const a = teamTickerLabel(mapped.teamA);
  const b = teamTickerLabel(mapped.teamB);
  const sa = (mapped.teamA.score ?? "").trim() || "—";
  const sb = (mapped.teamB.score ?? "").trim() || "—";
  const line = `${a} ${sa} vs ${b} ${sb}`;
  const info = mapped.matchInfo?.trim();
  if (a === "—" && b === "—" && info) return info;
  return line;
}

/** Finished / summary lines only — requires API `result.msg` (no live score fallbacks). */
function extractResultMsgOnlyForTicker(mixed: unknown[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  if (!Array.isArray(mixed)) return out;

  for (let i = 0; i < mixed.length; i++) {
    const row = mixed[i];
    if (!row || typeof row !== "object") continue;
    const rec = row as Record<string, unknown>;
    const msg = resultMessageForRow(rec, i);
    if (!msg?.trim()) continue;
    const id = matchRowId(rec, i);
    if (seen.has(id)) continue;
    seen.add(id);
    out.push(msg.trim());
  }
  return out;
}

/** When any match is live: one line per live match — team + runs only. */
function extractLiveTeamRunMessages(mixed: unknown[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  if (!Array.isArray(mixed)) return out;

  for (let i = 0; i < mixed.length; i++) {
    const row = mixed[i];
    if (!row || typeof row !== "object") continue;
    const rec = row as Record<string, unknown>;
    if (!rowIsLivePlay(rec, i)) continue;
    const msg = liveTeamRunTickerLine(rec, i).trim();
    if (!msg) continue;
    const id = matchRowId(rec, i);
    if (seen.has(id)) continue;
    seen.add(id);
    out.push(msg);
  }
  return out;
}

/**
 * Green highlight: first segment before ` vs ` (live score style), else before ` beat ` (finished).
 */
function ResultMsgColored({
  text,
  emphasisFirstVs,
}: {
  text: string;
  emphasisFirstVs?: boolean;
}) {
  const t = text.trim();

  if (emphasisFirstVs) {
    const vsMatch = t.match(/^(.+?)(\s+vs\s+)(.+)$/i);
    if (vsMatch) {
      return (
        <>
          <Text style={[styles.marqueeText, styles.marqueeWinner]}>{vsMatch[1]}</Text>
          <Text style={styles.marqueeText}>
            {vsMatch[2]}
            {vsMatch[3]}
          </Text>
        </>
      );
    }
  }

  const beatMatch = t.match(/^(.*?)(\s+beat\s+)/i);
  if (!beatMatch) {
    return <Text style={styles.marqueeText}>{t}</Text>;
  }
  const before = beatMatch[1];
  const beatWord = beatMatch[2];
  const after = t.slice(before.length + beatWord.length);
  return (
    <>
      <Text style={[styles.marqueeText, styles.marqueeWinner]}>{before}</Text>
      <Text style={styles.marqueeText}>
        {beatWord}
        {after}
      </Text>
    </>
  );
}

function MarqueeCycle({
  messages,
  emphasisFirstVs,
}: {
  messages: string[];
  emphasisFirstVs?: boolean;
}) {
  if (!messages.length) return null;
  return (
    <View style={styles.marqueeRow}>
      {messages.map((msg, i) => (
        <React.Fragment key={`${i}-${msg.slice(0, 24)}`}>
          <ResultMsgColored text={msg} emphasisFirstVs={emphasisFirstVs} />
          <Text style={styles.marqueeText}>{SEP}</Text>
        </React.Fragment>
      ))}
    </View>
  );
}

const LIVE_PILL_RADIUS = 10;

function MarqueeGradientAccent() {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const gradId = `marqueeStripGrad${uid}`;

  return (
    <View style={styles.accent}>
      <Svg width="100%" height="100%">
        <Defs>
          <LinearGradient id={gradId} x1="0" y1="0" x2="1" y2="0">
            <Stop offset="0" stopColor="#ef4444" />
            <Stop offset="0.5" stopColor="#facc15" />
            <Stop offset="1" stopColor="#22d3ee" />
          </LinearGradient>
        </Defs>
        <Rect x="0" y="0" width="100%" height="100%" fill={`url(#${gradId})`} />
      </Svg>
    </View>
  );
}

/** Fixed red LIVE pill — rounded corners + visible flicker (overlay + pulsing dot). */
function HeaderLivePill() {
  const flicker = useRef(new Animated.Value(0)).current;
  const dotPulse = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const flashLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(flicker, {
          toValue: 1,
          duration: 320,
          useNativeDriver: true,
        }),
        Animated.timing(flicker, {
          toValue: 0,
          duration: 380,
          useNativeDriver: true,
        }),
      ]),
    );
    const dotLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(dotPulse, {
          toValue: 1,
          duration: 450,
          useNativeDriver: true,
        }),
        Animated.timing(dotPulse, {
          toValue: 0,
          duration: 450,
          useNativeDriver: true,
        }),
      ]),
    );
    flashLoop.start();
    dotLoop.start();
    return () => {
      flashLoop.stop();
      dotLoop.stop();
    };
  }, [flicker, dotPulse]);

  const flashOpacity = flicker.interpolate({
    inputRange: [0, 1],
    outputRange: [0.12, 0.58],
  });

  const dotOpacity = dotPulse.interpolate({
    inputRange: [0, 1],
    outputRange: [0.65, 1],
  });

  const dotScale = dotPulse.interpolate({
    inputRange: [0, 1],
    outputRange: [0.92, 1.08],
  });

  return (
    <View style={liveStyles.wrap}>
      <View style={[StyleSheet.absoluteFillObject, liveStyles.solid]} />
      <Animated.View
        pointerEvents="none"
        style={[StyleSheet.absoluteFillObject, liveStyles.flash, { opacity: flashOpacity }]}
      />
      <View style={liveStyles.inner}>
        <Animated.View
          style={{
            opacity: dotOpacity,
            transform: [{ scale: dotScale }],
          }}
        >
          <View style={liveStyles.dot} />
        </Animated.View>
        <Text style={liveStyles.label}>LIVE</Text>
      </View>
    </View>
  );
}

const liveStyles = StyleSheet.create({
  wrap: {
    position: "relative",
    alignSelf: "center",
    overflow: "hidden",
    minWidth: 56,
    borderRadius: LIVE_PILL_RADIUS,
    justifyContent: "center",
    marginVertical: 3,
  },
  solid: {
    backgroundColor: Colors.trendingRed,
    borderRadius: LIVE_PILL_RADIUS,
  },
  flash: {
    backgroundColor: "rgba(255,255,255,0.5)",
    borderRadius: LIVE_PILL_RADIUS,
  },
  inner: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 9,
    paddingVertical: 5,
    gap: 5,
  },
  dot: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
    backgroundColor: Colors.white,
  },
  label: {
    fontSize: 10,
    fontWeight: "800",
    color: Colors.white,
    letterSpacing: 0.4,
  },
});

/**
 * Header ticker: gradient top bar, dark strip, optional fixed LIVE (left) + scrolling scores.
 * When any match is in play → only live rows, each as `TEAM runs vs TEAM runs`; otherwise all summary lines.
 */
export function HeaderMarquee() {
  const { data: mixed } = useGetMixedMatchesQuery();

  const hasAnyLiveMatch = useMemo(() => {
    const arr = mixed ?? [];
    if (!Array.isArray(arr)) return false;
    return arr.some((row, i) => {
      if (!row || typeof row !== "object") return false;
      return rowIsLivePlay(row as Record<string, unknown>, i);
    });
  }, [mixed]);

  const { messages, showLiveBadge, emphasisFirstVs } = useMemo(() => {
    const resultMsgOnly = extractResultMsgOnlyForTicker(mixed ?? []);
    const liveLines = extractLiveTeamRunMessages(mixed ?? []);
    const useLive = hasAnyLiveMatch && liveLines.length > 0;
    return {
      messages: useLive ? liveLines : resultMsgOnly,
      showLiveBadge: useLive,
      emphasisFirstVs: useLive,
    };
  }, [mixed, hasAnyLiveMatch]);

  const messagesSignature = useMemo(() => messages.join(SEP), [messages]);

  const translateX = useRef(new Animated.Value(0)).current;
  const [cycleWidth, setCycleWidth] = useState(0);
  const loopRef = useRef<Animated.CompositeAnimation | null>(null);

  useEffect(() => {
    loopRef.current?.stop();
    loopRef.current = null;
    translateX.setValue(0);
    setCycleWidth(0);
  }, [messagesSignature, showLiveBadge, translateX]);

  useEffect(() => {
    if (!messages.length) {
      loopRef.current?.stop();
      loopRef.current = null;
      return;
    }
    if (cycleWidth <= 0) return;

    loopRef.current?.stop();
    translateX.setValue(0);

    const duration = Math.min(45_000, Math.max(8_000, cycleWidth * 28));
    const loop = Animated.loop(
      Animated.timing(translateX, {
        toValue: -cycleWidth,
        duration,
        easing: Easing.linear,
        isInteraction: false,
        useNativeDriver: true,
      }),
      { iterations: -1, resetBeforeIteration: false },
    );
    loopRef.current = loop;
    loop.start();

    return () => {
      loop.stop();
      loopRef.current = null;
    };
  }, [messages.length, cycleWidth, messagesSignature, translateX]);

  if (!messages.length) return null;

  return (
    <View style={styles.wrap}>
      <MarqueeGradientAccent />
      <View style={styles.inner}>
        {showLiveBadge ? (
          <View style={styles.liveColumn}>
            <HeaderLivePill />
          </View>
        ) : null}
        <View style={styles.marqueeFlex}>
          <View style={styles.clip}>
            <Animated.View style={[styles.marqueeRow, { transform: [{ translateX }] }]}>
              <View
                key={messagesSignature}
                onLayout={(e) => {
                  const w = e.nativeEvent.layout.width;
                  if (w <= 0) return;
                  setCycleWidth((prev) => (Math.abs(prev - w) < 0.5 ? prev : w));
                }}
              >
                <MarqueeCycle messages={messages} emphasisFirstVs={emphasisFirstVs} />
              </View>
              <MarqueeCycle messages={messages} emphasisFirstVs={emphasisFirstVs} />
            </Animated.View>
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    backgroundColor: "#0a1628",
  },
  accent: {
    height: 2,
    width: "100%",
  },
  inner: {
    flexDirection: "row",
    alignItems: "stretch",
    minHeight: 28,
    backgroundColor: "#0a1628",
  },
  liveColumn: {
    justifyContent: "center",
    flexShrink: 0,
    paddingLeft: 8,
  },
  marqueeFlex: {
    flex: 1,
    minWidth: 0,
    justifyContent: "center",
    paddingVertical: 5,
    paddingLeft: 10,
    paddingRight: 10,
  },
  clip: {
    overflow: "hidden",
    width: "100%",
  },
  marqueeRow: {
    flexDirection: "row",
    flexWrap: "nowrap",
    alignItems: "center",
  },
  marqueeText: {
    color: Colors.homeLiveText,
    fontSize: 11,
    fontWeight: "600",
    flexShrink: 0,
  },
  marqueeWinner: {
    color: Colors.homeLiveAccent,
  },
});
