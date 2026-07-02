import React, { useMemo } from "react";
import { Text, View } from "react-native";
import Svg, { Circle, Line, Path, Text as SvgText } from "react-native-svg";
import { Colors } from "../../../../../Theme/colors";
import { chartStyles } from "./styles";

function buildRunRateSeries(maxOver: number) {
  const overs = Array.from({ length: maxOver + 1 }, (_, i) => i);
  const runsA = overs.map((o) =>
    Math.min(120, Math.round(o * 7.4 + (o % 4) * 2)),
  );
  const runsB = overs.map((o) =>
    Math.min(118, Math.round(o * 6.9 + 3 + (o % 3))),
  );
  return { overs, runsA, runsB };
}

export type RunRateChartProps = {
  width: number;
  teamAName: string;
  teamBName: string;
  colorA: string;
  colorB: string;
  chartTitle?: string;
};

export function RunRateChart({
  width,
  teamAName,
  teamBName,
  colorA,
  colorB,
  chartTitle = "RUN RATE COMPARISON",
}: RunRateChartProps) {
  const height = 200;
  const yLabelW = 28;
  const svgW = width - yLabelW;
  const padL = 40;
  const padR = 12;
  const padT = 12;
  const padB = 36;
  const innerW = svgW - padL - padR;
  const innerH = height - padT - padB;
  const maxRuns = 120;
  const maxOver = 15;

  const { overs, runsA, runsB } = useMemo(() => buildRunRateSeries(maxOver), []);

  const x = (o: number) => padL + (o / maxOver) * innerW;
  const y = (r: number) => padT + innerH - (r / maxRuns) * innerH;

  const linePath = (runs: number[]) => {
    if (!runs.length) return "";
    return runs
      .map((r, i) => {
        const px = x(overs[i]);
        const py = y(r);
        return `${i === 0 ? "M" : "L"} ${px.toFixed(1)} ${py.toFixed(1)}`;
      })
      .join(" ");
  };

  const yTicks = [0, 30, 60, 90, 120];
  const xLabelTicks = [1, 3, 5, 7, 9, 11, 13, 15];

  return (
    <View style={chartStyles.wrap}>
      <Text style={chartStyles.chartTitle}>{chartTitle}</Text>
      <View style={chartStyles.chartRow}>
        <View style={chartStyles.yAxisCaption}>
          <Text style={chartStyles.yAxisCaptionText}>Runs</Text>
        </View>
        <Svg width={svgW} height={height}>
          {yTicks.map((t) => (
            <Line
              key={`h-${t}`}
              x1={padL}
              y1={y(t)}
              x2={svgW - padR}
              y2={y(t)}
              stroke="#e2e8f0"
              strokeWidth={1}
              strokeDasharray="3 5"
            />
          ))}
          {[3, 6, 9, 12, 15].map((o) => (
            <Line
              key={`v-${o}`}
              x1={x(o)}
              y1={padT}
              x2={x(o)}
              y2={height - padB}
              stroke="#eef2f7"
              strokeWidth={1}
              strokeDasharray="4 6"
            />
          ))}
          {yTicks.map((t) => (
            <SvgText
              key={`yl-${t}`}
              x={padL - 6}
              y={y(t) + 4}
              fontSize={10}
              fill="#94a3b8"
              textAnchor="end"
            >
              {t}
            </SvgText>
          ))}
          {xLabelTicks.map((o) => (
            <SvgText
              key={`xl-${o}`}
              x={x(o)}
              y={height - 10}
              fontSize={10}
              fill="#94a3b8"
              textAnchor="middle"
            >
              {o}
            </SvgText>
          ))}
          <SvgText
            x={padL + innerW / 2}
            y={height - 2}
            fontSize={10}
            fill={Colors.textMuted}
            textAnchor="middle"
          >
            Overs
          </SvgText>
          <Path
            d={linePath(runsB)}
            stroke={colorB}
            strokeWidth={2}
            fill="none"
            strokeDasharray="6 4"
          />
          <Path
            d={linePath(runsA)}
            stroke={colorA}
            strokeWidth={2.5}
            fill="none"
          />
          <Circle cx={x(overs[maxOver])} cy={y(runsA[maxOver])} r={4} fill={colorA} />
          <Circle cx={x(overs[maxOver])} cy={y(runsB[maxOver])} r={4} fill={colorB} />
        </Svg>
      </View>
      <View style={chartStyles.legendRow}>
        <View style={chartStyles.legendItem}>
          <View style={[chartStyles.legendLine, { backgroundColor: colorA }]} />
          <Text style={[chartStyles.legendText, { color: colorA }]} numberOfLines={1}>
            {teamAName}
          </Text>
        </View>
        <View style={chartStyles.legendItem}>
          <Svg width={24} height={4}>
            <Line
              x1={0}
              y1={2}
              x2={24}
              y2={2}
              stroke={colorB}
              strokeWidth={3}
              strokeDasharray="5 4"
            />
          </Svg>
          <Text style={[chartStyles.legendText, { color: colorB }]} numberOfLines={1}>
            {teamBName}
          </Text>
        </View>
      </View>
    </View>
  );
}
