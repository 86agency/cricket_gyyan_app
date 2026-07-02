import React from "react";
import { Image, Text, View } from "react-native";
import type { PlayerData } from "../../../../../utils/types";
import type { PartnershipRow as PartnershipRowType } from "../matchMappers";
import { styles } from "./styles";

export function playerThumbUri(players: PlayerData[] | undefined, key?: string): string | null {
  if (!key || !players?.length) return null;
  const pl = players.find(
    (p) => String(p.key ?? (p as Record<string, unknown>).player_key ?? "") === key,
  ) as Record<string, unknown> | undefined;
  if (!pl) return null;
  const u = pl.image ?? pl.image_url ?? pl.player_image ?? pl.thumb;
  return typeof u === "string" && u.trim() ? u.trim() : null;
}

function PlayerFace({
  name,
  imageUri,
  size = 40,
}: {
  name: string;
  imageUri: string | null;
  size?: number;
}) {
  const initial = (name.trim().charAt(0) || "?").toUpperCase();
  if (imageUri) {
    return (
      <Image
        source={{ uri: imageUri }}
        style={{ width: size, height: size, borderRadius: size / 2 }}
        accessibilityIgnoresInvertColors
      />
    );
  }
  return (
    <View
      style={[
        styles.faceFallback,
        { width: size, height: size, borderRadius: size / 2 },
      ]}
    >
      <Text style={styles.faceFallbackTxt}>{initial}</Text>
    </View>
  );
}

function formatRB(r?: number, b?: number): string {
  if (r == null && b == null) return "—";
  if (r != null && b != null) return `${r} (${b})`;
  if (r != null) return String(r);
  return String(b ?? "—");
}

export function PartnershipRow({
  row,
  players,
}: {
  row: PartnershipRowType;
  players: PlayerData[] | undefined;
}) {
  const r1 = row.player1Runs;
  const r2 = row.player2Runs;
  let leftPct = 50;
  let showGreyBar = true;
  if (r1 != null && r2 != null && r1 + r2 > 0) {
    showGreyBar = false;
    leftPct = Math.round((100 * r1) / (r1 + r2));
  }
  const img1 = playerThumbUri(players, row.player1Key);
  const img2 = playerThumbUri(players, row.player2Key);

  return (
    <View style={styles.psRow}>
      <View style={styles.psSide}>
        <PlayerFace name={row.player1Name} imageUri={img1} />
        <View style={styles.psNameBlock}>
          <Text style={styles.psName} numberOfLines={2}>
            {row.player1Name}
          </Text>
          <Text style={styles.psSub}>{formatRB(row.player1Runs, row.player1Balls)}</Text>
        </View>
      </View>
      <View style={styles.psMid}>
        <Text style={styles.psTotal}>
          {row.runs} ({row.balls})
        </Text>
        <View style={styles.psBarTrack}>
          {showGreyBar ? (
            <View style={styles.psBarEmpty} />
          ) : (
            <>
              <View style={[styles.psBarLeft, { flex: Math.max(leftPct, 1) }]} />
              <View style={[styles.psBarRight, { flex: Math.max(100 - leftPct, 1) }]} />
            </>
          )}
        </View>
      </View>
      <View style={[styles.psSide, styles.psSideRight]}>
        <View style={styles.psNameBlockRight}>
          <Text style={[styles.psName, styles.psNameRight]} numberOfLines={2}>
            {row.player2Name}
          </Text>
          <Text style={[styles.psSub, styles.psSubRight]}>
            {formatRB(row.player2Runs, row.player2Balls)}
          </Text>
        </View>
        <PlayerFace name={row.player2Name} imageUri={img2} />
      </View>
    </View>
  );
}
