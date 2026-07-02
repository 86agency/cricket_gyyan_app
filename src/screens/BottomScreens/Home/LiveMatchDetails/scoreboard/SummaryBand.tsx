import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { Colors } from "../../../../../Theme/colors";
import { SCOREBOARD_THEME } from "./scoreboardTheme";

type Props = {
  title: string;
  content?: string;
  arrayContent?: { playerName: string; playerId: string }[];
  nameStyle?: { color?: string };
  /** Mint band for innings total (Cricbuzz-style). */
  variant?: "default" | "total";
};

export const SummaryBand = ({
  title,
  content,
  arrayContent,
  nameStyle,
  variant = "default",
}: Props) => {
  const names =
    arrayContent?.filter((x) => x.playerName && x.playerId) ?? [];

  return (
    <View style={[styles.wrap, variant === "total" && styles.wrapTotal]}>
      <Text style={[styles.title, variant === "total" && styles.titleTotal]}>
        {title}
      </Text>
      {content != null && content !== "" ? (
        <Text style={[styles.body, variant === "total" && styles.bodyTotal]}>
          {content}
        </Text>
      ) : null}
      {names.length > 0 ? (
        <Text style={styles.names}>
          {names.map((n, i) => (
            <Text
              key={n.playerId}
              style={[styles.nameLink, nameStyle]}
            >
              {n.playerName}
              {i < names.length - 1 ? ", " : ""}
            </Text>
          ))}
        </Text>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  wrap: {
    marginHorizontal: 16,
    marginTop: 10,
    paddingBottom: 4,
  },
  wrapTotal: {
    backgroundColor: SCOREBOARD_THEME.totalBandBg,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 10,
    marginTop: 12,
  },
  title: {
    fontSize: 12,
    fontWeight: "800",
    color: Colors.textMuted,
    marginBottom: 4,
    textTransform: "uppercase",
    letterSpacing: 0.4,
  },
  titleTotal: {
    color: "#374151",
  },
  body: {
    fontSize: 13,
    color: Colors.text,
    lineHeight: 19,
  },
  bodyTotal: {
    fontSize: 14,
    fontWeight: "800",
    color: "#111827",
  },
  names: {
    fontSize: 13,
    lineHeight: 20,
  },
  nameLink: {
    color: "#2563eb",
    fontWeight: "600",
  },
});
