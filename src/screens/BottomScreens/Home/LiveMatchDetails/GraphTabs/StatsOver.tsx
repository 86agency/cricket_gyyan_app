import React, { useMemo, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import Svg, { Circle, Line, Rect, Text as SvgText } from "react-native-svg";
import { useGetAllMatchManhattanQuery } from "../../../../../redux/match/matchApi";
import { Colors } from "../../../../../Theme/colors";
import type { LiveMatch } from "../../components/LiveMatchCard";
import { chartStyles, styles } from "./styles";
import { parseManhattanChartRaw, type ParsedRunRate } from "./runRateTypes";

/** Shared with the Wickets legend on the Run Rate / Manhattan tabs. */
const WICKET_DOT_COLOR = "#111827";

type SeriesFilter = "both" | 0 | 1;

function niceYMaxManhattan(values: number[]): number {
  const m = Math.max(0, ...values, 1);
  const padded = Math.ceil(m * 1.12);
  const caps = [6, 9, 12, 15, 18, 21, 24, 30, 36, 45, 60];
  for (const c of caps) {
    if (padded <= c) return c;
  }
  return Math.ceil(padded / 6) * 6;
}

function yTicksManhattan(maxY: number): number[] {
  const step = maxY <= 9 ? 3 : maxY <= 18 ? 3 : maxY <= 30 ? 6 : 10;
  const out: number[] = [];
  for (let t = 0; t <= maxY + 0.001; t += step) {
    out.push(t);
  }
  return out;
}

type BarGeom = {
  n: number;
  clusterW: number;
  padL: number;
  padT: number;
  padR: number;
  padB: number;
  innerH: number;
  innerW: number;
  yMax: number;
  yScale: (v: number) => number;
  avg0: number | null;
  avg1: number | null;
  bars: {
    i: number;
    xOver: number;
    r0: number;
    r1: number;
    w0: number;
    w1: number;
    left0: number;
    w0w: number;
    left1: number;
    w1w: number;
    show0: boolean;
    show1: boolean;
  }[];
};

function buildBarGeom(
  parsed: ParsedRunRate,
  show0: boolean,
  show1: boolean,
  svgW: number,
  height: number,
  padL: number,
  padR: number,
  padT: number,
  padB: number,
): BarGeom {
  const { x, y0, y1, w0, w1 } = parsed;
  const innerW = svgW - padL - padR;
  const innerH = height - padT - padB;
  const l0 = Math.min(x.length, y0.length);
  const l1 = Math.min(x.length, y1.length);
  const n = Math.max(l0, l1, 1);

  const vals: number[] = [];
  for (let i = 0; i < n; i++) {
    if (show0 && i < y0.length) vals.push(y0[i]);
    if (show1 && i < y1.length) vals.push(y1[i]);
  }
  const yMax = niceYMaxManhattan(vals.length ? vals : [6]);
  const yScale = (yv: number) => padT + innerH - (yv / yMax) * innerH;

  let sum0 = 0;
  let sum1 = 0;
  for (let i = 0; i < l0; i++) sum0 += y0[i];
  for (let i = 0; i < l1; i++) sum1 += y1[i];
  const avg0 = l0 > 0 && show0 ? sum0 / l0 : null;
  const avg1 = l1 > 0 && show1 ? sum1 / l1 : null;

  const clusterW = innerW / n;
  const bars: BarGeom["bars"] = [];

  for (let i = 0; i < n; i++) {
    const xOver = x[i] ?? i + 1;
    const r0 = i < y0.length ? y0[i] : 0;
    const r1 = i < y1.length ? y1[i] : 0;
    const wk0 = i < w0.length ? w0[i] : 0;
    const wk1 = i < w1.length ? w1[i] : 0;
    const clusterLeft = padL + i * clusterW;
    const inset = clusterW * 0.08;
    const innerCW = clusterW - inset * 2;

    let left0 = 0;
    let w0w = 0;
    let left1 = 0;
    let w1w = 0;

    if (show0 && show1) {
      const gap = innerCW * 0.12;
      w0w = (innerCW - gap) / 2;
      w1w = w0w;
      left0 = clusterLeft + inset + (innerCW - (w0w * 2 + gap)) / 2;
      left1 = left0 + w0w + gap;
    } else if (show0) {
      w0w = innerCW * 0.62;
      left0 = clusterLeft + (clusterW - w0w) / 2;
    } else if (show1) {
      w1w = innerCW * 0.62;
      left1 = clusterLeft + (clusterW - w1w) / 2;
    }

    bars.push({
      i,
      xOver,
      r0,
      r1,
      w0: wk0,
      w1: wk1,
      left0,
      w0w,
      left1,
      w1w,
      show0,
      show1,
    });
  }

  return {
    n,
    clusterW,
    padL,
    padT,
    padR,
    padB,
    innerH,
    innerW,
    yMax,
    yScale,
    avg0,
    avg1,
    bars,
  };
}

type ManhattanBarsProps = {
  width: number;
  parsed: ParsedRunRate;
  show0: boolean;
  show1: boolean;
  selectedIndex: number | null;
  onSelectIndex: (i: number | null) => void;
};

function ManhattanBarsChart({
  width,
  parsed,
  show0,
  show1,
  selectedIndex,
  onSelectIndex,
}: ManhattanBarsProps) {
  const height = 216;
  const yLabelW = 30;
  const svgW = width - yLabelW;
  const padL = 34;
  const padR = 8;
  const padT = 10;
  const padB = 38;

  const geom = useMemo(
    () => buildBarGeom(parsed, show0, show1, svgW, height, padL, padR, padT, padB),
    [parsed, show0, show1, svgW, height, padL, padR, padT, padB],
  );

  const yTicks = useMemo(() => yTicksManhattan(geom.yMax), [geom.yMax]);
  const { yScale, clusterW, bars, avg0, avg1, padL: pL, padT: pT, innerH, innerW } = geom;

  const labelStep = geom.n > 20 ? 2 : geom.n > 14 ? 2 : 1;

  const tooltipLines =
    selectedIndex != null && selectedIndex >= 0 && selectedIndex < bars.length
      ? (() => {
          const b = bars[selectedIndex];
          const parts: string[] = [];
          if (show0) parts.push(`${parsed.chip0}: ${b.r0}`);
          if (show1) parts.push(`${parsed.chip1}: ${b.r1}`);
          return `Over ${b.xOver} | ${parts.join(" • ")}`;
        })()
      : null;

  const tooltip = tooltipLines ? (
    <View
      style={{
        position: "absolute",
        left: Math.max(
          8,
          Math.min(
            width - 168,
            yLabelW + pL + (selectedIndex ?? 0) * clusterW + clusterW / 2 - 72,
          ),
        ),
        top: 4,
        backgroundColor: "#fff",
        paddingVertical: 8,
        paddingHorizontal: 12,
        borderRadius: 10,
        borderWidth: StyleSheet.hairlineWidth,
        borderColor: "#e2e8f0",
        shadowColor: "#000",
        shadowOpacity: 0.12,
        shadowRadius: 6,
        shadowOffset: { width: 0, height: 2 },
        elevation: 4,
        zIndex: 4,
      }}
    >
      <Text style={{ fontSize: 12, fontWeight: "800", color: Colors.text }}>{tooltipLines}</Text>
    </View>
  ) : null;

  return (
    <View style={{ position: "relative" }}>
      {tooltip}
      <View style={chartStyles.chartRow}>
        <View style={chartStyles.yAxisCaption}>
          <Text style={chartStyles.yAxisCaptionText} numberOfLines={1}>
            {parsed.yAxisLabel}
          </Text>
        </View>
        <View style={{ position: "relative", width: svgW }}>
          <Svg width={svgW} height={height}>
            {yTicks.map((t) => (
              <Line
                key={`h-${t}`}
                x1={pL}
                y1={yScale(t)}
                x2={svgW - padR}
                y2={yScale(t)}
                stroke="#e2e8f0"
                strokeWidth={1}
                strokeDasharray="4 6"
              />
            ))}
            {yTicks.map((t) => (
              <SvgText
                key={`yl-${t}`}
                x={pL - 6}
                y={yScale(t) + 4}
                fontSize={10}
                fill="#94a3b8"
                textAnchor="end"
              >
                {t}
              </SvgText>
            ))}
            {selectedIndex != null &&
            selectedIndex >= 0 &&
            selectedIndex < geom.n ? (
              <Rect
                x={pL + selectedIndex * clusterW}
                y={pT}
                width={clusterW}
                height={innerH}
                fill="rgba(148, 163, 184, 0.28)"
              />
            ) : null}
            {avg0 != null && show0 ? (
              <Line
                x1={pL}
                y1={yScale(avg0)}
                x2={svgW - padR}
                y2={yScale(avg0)}
                stroke={parsed.c0}
                strokeWidth={1.5}
                strokeDasharray="5 5"
              />
            ) : null}
            {avg1 != null && show1 ? (
              <Line
                x1={pL}
                y1={yScale(avg1)}
                x2={svgW - padR}
                y2={yScale(avg1)}
                stroke={parsed.c1}
                strokeWidth={1.5}
                strokeDasharray="5 5"
              />
            ) : null}
            {bars.map((b) => {
              const y0b = yScale(0);
              const pieces: React.ReactNode[] = [];
              if (b.show0 && b.w0w > 0) {
                const h0 = y0b - yScale(b.r0);
                pieces.push(
                  <Rect
                    key={`b0-${b.i}`}
                    x={b.left0}
                    y={yScale(b.r0)}
                    width={b.w0w}
                    height={Math.max(0, h0)}
                    rx={3}
                    fill={parsed.c0}
                  />,
                );
                if (Number(b.w0) >= 1) {
                  pieces.push(
                    <Circle
                      key={`w0-${b.i}`}
                      cx={b.left0 + b.w0w / 2}
                      cy={yScale(b.r0) - 7}
                      r={4.2}
                      fill={WICKET_DOT_COLOR}
                      stroke="#fff"
                      strokeWidth={1}
                    />,
                  );
                }
              }
              if (b.show1 && b.w1w > 0) {
                const h1 = y0b - yScale(b.r1);
                pieces.push(
                  <Rect
                    key={`b1-${b.i}`}
                    x={b.left1}
                    y={yScale(b.r1)}
                    width={b.w1w}
                    height={Math.max(0, h1)}
                    rx={3}
                    fill={parsed.c1}
                  />,
                );
                if (Number(b.w1) >= 1) {
                  pieces.push(
                    <Circle
                      key={`w1-${b.i}`}
                      cx={b.left1 + b.w1w / 2}
                      cy={yScale(b.r1) - 7}
                      r={4.2}
                      fill={WICKET_DOT_COLOR}
                      stroke="#fff"
                      strokeWidth={1}
                    />,
                  );
                }
              }
              return <React.Fragment key={`col-${b.i}`}>{pieces}</React.Fragment>;
            })}
            {bars.map((b, idx) => {
              if (idx % labelStep !== 0 && idx !== bars.length - 1) return null;
              const cx = pL + idx * clusterW + clusterW / 2;
              return (
                <SvgText
                  key={`xt-${idx}`}
                  x={cx}
                  y={height - 14}
                  fontSize={9}
                  fill="#94a3b8"
                  textAnchor="middle"
                >
                  {String(b.xOver)}
                </SvgText>
              );
            })}
            <SvgText
              x={pL + innerW / 2}
              y={height - 2}
              fontSize={10}
              fill={Colors.textMuted}
              textAnchor="middle"
            >
              {parsed.xAxisLabel}
            </SvgText>
          </Svg>
          <View
            pointerEvents="box-none"
            style={{
              position: "absolute",
              left: pL,
              top: pT,
              width: innerW,
              height: innerH,
              flexDirection: "row",
            }}
          >
            {bars.map((b) => (
              <Pressable
                key={`hit-${b.i}`}
                style={{ flex: 1 }}
                onPress={() => onSelectIndex(selectedIndex === b.i ? null : b.i)}
              />
            ))}
          </View>
        </View>
      </View>
    </View>
  );
}

export function StatsOver({ match }: { match: LiveMatch }) {
  const { width } = useWindowDimensions();
  const chartW = width - 32;
  const matchKey = match?.id ?? "";
  const [seriesFilter, setSeriesFilter] = useState<SeriesFilter>("both");
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);

  const { data: manhattanRaw, isLoading, isError } = useGetAllMatchManhattanQuery(matchKey, {
    skip: !matchKey,
  });

  const parsed = useMemo(() => parseManhattanChartRaw(manhattanRaw), [manhattanRaw]);

  const show0 = seriesFilter === "both" || seriesFilter === 0;
  const show1 = seriesFilter === "both" || seriesFilter === 1;

  const hasWickets = useMemo(() => {
    if (!parsed) return false;
    return (
      parsed.w0.some((v) => Number(v) >= 1) || parsed.w1.some((v) => Number(v) >= 1)
    );
  }, [parsed]);

  return (
    <View style={styles.chartsColumn}>
      <View style={[styles.card, styles.chartCardOuter]}>
        {isLoading && !parsed ? (
          <View style={{ paddingVertical: 40, alignItems: "center" }}>
            <ActivityIndicator size="small" />
            <Text style={[styles.emptyBody, { marginTop: 10 }]}>Loading runs per over…</Text>
          </View>
        ) : isError && !parsed ? (
          <View style={{ paddingVertical: 24, paddingHorizontal: 12 }}>
            <Text style={styles.graphHelpTitle}>Runs per over unavailable</Text>
            <Text style={styles.graphHelp}>Try again when match stats are synced.</Text>
          </View>
        ) : parsed ? (
          <>
            <View style={styles.runRateFilterRow}>
              <Pressable
                style={[
                  styles.runRateFilterChip,
                  seriesFilter === "both" && styles.runRateFilterChipOn,
                ]}
                onPress={() => {
                  setSeriesFilter("both");
                  setSelectedIndex(null);
                }}
              >
                <Text
                  style={[
                    styles.runRateFilterChipTxt,
                    seriesFilter === "both" && styles.runRateFilterChipTxtOn,
                  ]}
                >
                  Both
                </Text>
              </Pressable>
              <Pressable
                style={[
                  styles.runRateFilterChip,
                  seriesFilter === 0 && styles.runRateFilterChipOn,
                ]}
                onPress={() => {
                  setSeriesFilter(0);
                  setSelectedIndex(null);
                }}
              >
                <Text
                  style={[
                    styles.runRateFilterChipTxt,
                    seriesFilter === 0 && styles.runRateFilterChipTxtOn,
                  ]}
                  numberOfLines={1}
                >
                  {parsed.chip0}
                </Text>
              </Pressable>
              <Pressable
                style={[
                  styles.runRateFilterChip,
                  seriesFilter === 1 && styles.runRateFilterChipOn,
                ]}
                onPress={() => {
                  setSeriesFilter(1);
                  setSelectedIndex(null);
                }}
              >
                <Text
                  style={[
                    styles.runRateFilterChipTxt,
                    seriesFilter === 1 && styles.runRateFilterChipTxtOn,
                  ]}
                  numberOfLines={1}
                >
                  {parsed.chip1}
                </Text>
              </Pressable>
            </View>
            <Text style={styles.runRateChartTitle}>Runs per over</Text>
            <View style={chartStyles.wrap}>
              <ManhattanBarsChart
                width={chartW}
                parsed={parsed}
                show0={show0}
                show1={show1}
                selectedIndex={selectedIndex}
                onSelectIndex={setSelectedIndex}
              />
            </View>
            <View style={styles.runRateLegendRow}>
              {show0 ? (
                <View style={styles.runRateLegendItem}>
                  <View style={[styles.runRateLegendDot, { backgroundColor: parsed.c0 }]} />
                  <Text style={styles.runRateLegendTxt}>{parsed.chip0}</Text>
                </View>
              ) : null}
              {show1 ? (
                <View style={styles.runRateLegendItem}>
                  <View style={[styles.runRateLegendDot, { backgroundColor: parsed.c1 }]} />
                  <Text style={styles.runRateLegendTxt}>{parsed.chip1}</Text>
                </View>
              ) : null}
              {(show0 || show1) && hasWickets ? (
                <View style={styles.runRateLegendItem}>
                  <View style={[styles.runRateLegendDot, { backgroundColor: "#111827" }]} />
                  <Text style={styles.runRateLegendTxt}>Wickets</Text>
                </View>
              ) : null}
              <View style={styles.runRateLegendItem}>
                <View
                  style={{
                    width: 18,
                    height: 0,
                    borderBottomWidth: 2,
                    borderBottomColor: "#64748b",
                    borderStyle: "dashed",
                  }}
                />
                <Text style={styles.runRateLegendTxt}>Avg RR</Text>
              </View>
            </View>
            <Text style={styles.statsOverFooter}>
              • This graph shows the runs scored over-by-over. Tap to interact.
            </Text>
          </>
        ) : (
          <View style={{ paddingVertical: 20, paddingHorizontal: 12 }}>
            <Text style={styles.emptyBody}>No runs-per-over data for this match yet.</Text>
          </View>
        )}
      </View>
    </View>
  );
}
