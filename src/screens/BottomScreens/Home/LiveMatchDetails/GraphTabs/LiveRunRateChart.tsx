import React, { useMemo, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import Svg, { Circle, Line, Path, Text as SvgText } from "react-native-svg";
import { Colors } from "../../../../../Theme/colors";
import type { ParsedRunRate } from "./runRateTypes";
import { chartStyles } from "./styles";

/** Wicket marker color shared with the legend on the Run Rate tab. */
const WICKET_DOT_COLOR = "#111827";

export type LiveLineChartVariant = "run_rate" | "worm";

type Props = {
  width: number;
  parsed: ParsedRunRate;
  showSeries0: boolean;
  showSeries1: boolean;
  /** `worm` = cumulative runs on Y (larger scale). Default `run_rate`. */
  variant?: LiveLineChartVariant;
};

function seriesLen(x: number[], y: number[]): number {
  return Math.min(x.length, y.length);
}

function niceYMax(values: number[]): number {
  const m = Math.max(0, ...values, 1);
  const cap = Math.ceil(m * 1.08 * 2) / 2;
  return Math.max(6, Math.min(16, cap));
}

function yTickValues(maxY: number): number[] {
  const step = maxY <= 6 ? 2 : maxY <= 12 ? 2 : 4;
  const out: number[] = [];
  for (let t = 0; t <= maxY + 0.001; t += step) {
    out.push(Math.round(t * 100) / 100);
  }
  return out;
}

function niceYMaxWorm(values: number[]): number {
  const m = Math.max(0, ...values, 1);
  const padded = Math.ceil(m * 1.06);
  const steps = [60, 120, 180, 240, 300, 360, 420, 480, 540, 600, 720];
  for (const s of steps) {
    if (padded <= s) return s;
  }
  return Math.ceil(padded / 60) * 60;
}

function yTickValuesWorm(maxY: number): number[] {
  const step = maxY >= 240 ? 60 : maxY >= 120 ? 30 : 20;
  const out: number[] = [];
  for (let t = 0; t <= maxY + 0.001; t += step) {
    out.push(t);
  }
  return out;
}

export function LiveRunRateChart({
  width,
  parsed,
  showSeries0,
  showSeries1,
  variant = "run_rate",
}: Props) {
  const height = 210;
  const yLabelW = 30;
  const svgW = width - yLabelW;
  const padL = 36;
  const padR = 10;
  const padT = 10;
  const padB = 40;
  const innerW = svgW - padL - padR;
  const innerH = height - padT - padB;

  const { x, y0, y1, w0, w1, c0, c1, xAxisLabel, yAxisLabel } = parsed;
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);

  const geom = useMemo(() => {
    const l0 = seriesLen(x, y0);
    const l1 = seriesLen(x, y1);
    const maxTake = Math.max(l0, l1, 1);
    const xs = x.slice(0, maxTake);
    const minXV = xs.length ? Math.min(...xs) : 0;
    const maxXV = xs.length ? Math.max(...xs) : 1;
    const vals: number[] = [];
    if (showSeries0) for (let j = 0; j < l0; j++) vals.push(y0[j]);
    if (showSeries1) for (let j = 0; j < l1; j++) vals.push(y1[j]);
    const maxYV =
      variant === "worm"
        ? niceYMaxWorm(vals.length ? vals : [60])
        : niceYMax(vals.length ? vals : [6]);

    const xScale = (xv: number) => {
      const span = maxXV - minXV || 1;
      return padL + ((xv - minXV) / span) * innerW;
    };
    const yScale = (yv: number) => padT + innerH - (yv / maxYV) * innerH;

    const buildPath = (y: number[], len: number) => {
      if (len < 2) return "";
      let d = "";
      for (let j = 0; j < len; j++) {
        const px = xScale(x[j]);
        const py = yScale(y[j]);
        d += `${j === 0 ? "M" : "L"} ${px.toFixed(1)} ${py.toFixed(1)} `;
      }
      return d.trim();
    };

    const dots: { cx: number; cy: number; fill: string; key: string }[] = [];
    const pushWickets = (y: number[], w: number[], len: number, prefix: string) => {
      for (let j = 0; j < len; j++) {
        if (Number(w[j]) >= 1) {
          dots.push({
            cx: xScale(x[j]),
            cy: yScale(y[j]),
            fill: WICKET_DOT_COLOR,
            key: `${prefix}-w-${j}`,
          });
        }
      }
    };
    if (showSeries0) pushWickets(y0, w0, l0, "s0");
    if (showSeries1) pushWickets(y1, w1, l1, "s1");

    const span = maxXV - minXV || 1;
    const step = span > 40 ? 10 : span > 20 ? 5 : 2;
    const xTickVals: number[] = [];
    for (let v = Math.ceil(minXV / step) * step; v <= maxXV + 0.01; v += step) {
      xTickVals.push(v);
    }
    if (!xTickVals.includes(minXV)) xTickVals.unshift(minXV);
    if (!xTickVals.includes(maxXV)) xTickVals.push(maxXV);
    const xTicks = [...new Set(xTickVals)].sort((a, b) => a - b).slice(0, 12);

    const len = Math.max(l0, l1);
    const points: {
      i: number;
      cx: number;
      xv: number;
      has0: boolean;
      has1: boolean;
      v0: number;
      v1: number;
    }[] = [];
    for (let j = 0; j < len; j++) {
      const xv = x[j];
      if (xv == null) continue;
      points.push({
        i: j,
        cx: xScale(xv),
        xv,
        has0: showSeries0 && j < l0,
        has1: showSeries1 && j < l1,
        v0: j < l0 ? y0[j] : 0,
        v1: j < l1 ? y1[j] : 0,
      });
    }

    return {
      minX: minXV,
      maxX: maxXV,
      maxY: maxYV,
      path0: showSeries0 ? buildPath(y0, l0) : "",
      path1: showSeries1 ? buildPath(y1, l1) : "",
      wicketDots: dots,
      yTicks: variant === "worm" ? yTickValuesWorm(maxYV) : yTickValues(maxYV),
      xTicks,
      xScale,
      yScale,
      points,
    };
  }, [
    x,
    y0,
    y1,
    w0,
    w1,
    c0,
    c1,
    showSeries0,
    showSeries1,
    innerW,
    innerH,
    padL,
    padT,
    variant,
  ]);

  const { maxY, path0, path1, wicketDots, yTicks, xTicks, xScale, yScale, points } = geom;

  const safeSelected =
    selectedIndex != null && selectedIndex >= 0 && selectedIndex < points.length
      ? selectedIndex
      : null;
  const selectedPoint = safeSelected != null ? points[safeSelected] : null;

  /** Tap-target width per data point — caps so few-overs cases still feel right. */
  const hitWidth =
    points.length > 1 ? Math.min(56, Math.max(18, innerW / points.length)) : 56;

  /** Tooltip placement around the selected dot, clamped inside the chart card. */
  const tooltipWidth = 168;
  const yLabelInset = yLabelW;
  const tooltipLeft = selectedPoint
    ? Math.max(
        4,
        Math.min(
          width - tooltipWidth - 4,
          yLabelInset + selectedPoint.cx - tooltipWidth / 2,
        ),
      )
    : 0;
  const formatRate = (n: number) =>
    Number.isFinite(n) ? (Math.round(n * 100) / 100).toFixed(2) : "—";

  return (
    <View style={[chartStyles.wrap, { position: "relative" }]}>
      {selectedPoint ? (
        <View
          pointerEvents="none"
          style={[styles.tooltip, { left: tooltipLeft }]}
        >
          <Text style={styles.tooltipTitle}>Over {selectedPoint.xv}</Text>
          <View style={styles.tooltipDivider} />
          {selectedPoint.has0 ? (
            <Text style={[styles.tooltipRow, { color: Colors.text }]}>
              {parsed.name0}: {formatRate(selectedPoint.v0)}
            </Text>
          ) : null}
          {selectedPoint.has1 ? (
            <Text style={[styles.tooltipRow, { color: Colors.text }]}>
              {parsed.name1}: {formatRate(selectedPoint.v1)}
            </Text>
          ) : null}
        </View>
      ) : null}
      <View style={chartStyles.chartRow}>
        <View style={chartStyles.yAxisCaption}>
          <Text style={chartStyles.yAxisCaptionText} numberOfLines={1}>
            {yAxisLabel}
          </Text>
        </View>
        <View style={{ position: "relative", width: svgW }}>
          <Svg width={svgW} height={height}>
            {yTicks.map((t) => (
              <Line
                key={`h-${t}`}
                x1={padL}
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
                x={padL - 6}
                y={yScale(t) + 4}
                fontSize={10}
                fill="#94a3b8"
                textAnchor="end"
              >
                {Number.isInteger(t) ? String(t) : t.toFixed(1)}
              </SvgText>
            ))}
            {xTicks.map((xv) => (
              <SvgText
                key={`xl-${xv}`}
                x={xScale(xv)}
                y={height - 12}
                fontSize={9}
                fill="#94a3b8"
                textAnchor="middle"
              >
                {xv}
              </SvgText>
            ))}
            <SvgText
              x={padL + innerW / 2}
              y={height - 2}
              fontSize={10}
              fill={Colors.textMuted}
              textAnchor="middle"
            >
              {xAxisLabel}
            </SvgText>
            {selectedPoint ? (
              <Line
                x1={selectedPoint.cx}
                y1={padT}
                x2={selectedPoint.cx}
                y2={height - padB}
                stroke="#94a3b8"
                strokeWidth={1}
              />
            ) : null}
            {path1 ? <Path d={path1} stroke={c1} strokeWidth={2.2} fill="none" /> : null}
            {path0 ? <Path d={path0} stroke={c0} strokeWidth={2.2} fill="none" /> : null}
            {wicketDots.map((d) => (
              <Circle
                key={d.key}
                cx={d.cx}
                cy={d.cy}
                r={4.5}
                fill={d.fill}
                stroke="#fff"
                strokeWidth={1}
              />
            ))}
            {selectedPoint && selectedPoint.has0 ? (
              <Circle
                cx={selectedPoint.cx}
                cy={yScale(selectedPoint.v0)}
                r={5}
                fill={c0}
                stroke="#fff"
                strokeWidth={1.5}
              />
            ) : null}
            {selectedPoint && selectedPoint.has1 ? (
              <Circle
                cx={selectedPoint.cx}
                cy={yScale(selectedPoint.v1)}
                r={5}
                fill={c1}
                stroke="#fff"
                strokeWidth={1.5}
              />
            ) : null}
          </Svg>
          {/** Invisible per-point tap targets so users can tap the line, not just a small dot. */}
          {points.map((p) => (
            <Pressable
              key={`hit-${p.i}`}
              onPress={() =>
                setSelectedIndex((cur) => (cur === p.i ? null : p.i))
              }
              style={{
                position: "absolute",
                left: p.cx - hitWidth / 2,
                top: padT,
                width: hitWidth,
                height: innerH,
              }}
            />
          ))}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  tooltip: {
    position: "absolute",
    top: -4,
    width: 168,
    backgroundColor: "#fff",
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: "#e2e8f0",
    shadowColor: "#000",
    shadowOpacity: 0.12,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 4,
    zIndex: 5,
  },
  tooltipTitle: {
    fontSize: 14,
    fontWeight: "800",
    color: Colors.text,
  },
  tooltipDivider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: "#e2e8f0",
    marginVertical: 6,
  },
  tooltipRow: {
    fontSize: 13,
    fontWeight: "600",
    marginTop: 2,
  },
});
