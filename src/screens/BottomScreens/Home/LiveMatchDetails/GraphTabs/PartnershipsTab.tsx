import React, { useEffect, useMemo, useState } from "react";
import { ActivityIndicator, Pressable, Text, View } from "react-native";
import { useGetAllMatchPartnershipsQuery } from "../../../../../redux/match/matchApi";
import type { CurrentScoreCardData, PlayerData } from "../../../../../utils/types";
import type { LiveMatch } from "../../components/LiveMatchCard";
import type { PartnershipRow as PartnershipRowType } from "../matchMappers";
import {
  getChronologicalInnings,
  getPartnershipRows,
  getTeamLabelForInnings,
  inningHasScorecardContent,
} from "../scoreboard/scorecardData";
import { PartnershipRow } from "./PartnershipRow";
import { styles } from "./styles";

function asRecord(o: unknown): Record<string, unknown> {
  return o && typeof o === "object" ? (o as Record<string, unknown>) : {};
}

function str(v: unknown): string {
  return v != null && String(v).trim() !== "" ? String(v).trim() : "";
}

function num(v: unknown): number | undefined {
  const n = Number(v);
  return Number.isFinite(n) ? n : undefined;
}

/** API may return a bare array or `{ data | innings: [...] }`. */
function normalizePartnershipsPayload(raw: unknown): unknown[] | null {
  if (Array.isArray(raw)) return raw;
  if (raw && typeof raw === "object") {
    const o = raw as Record<string, unknown>;
    if (Array.isArray(o.innings)) return o.innings;
    if (Array.isArray(o.data)) return o.data;
    if (Array.isArray(o.partnerships)) return o.partnerships;
  }
  return null;
}

function teamChipLabel(block: unknown): string {
  const o = asRecord(block);
  const team = asRecord(o.team);
  const code = str(team.code);
  const name = str(team.name);
  return code || name || "—";
}

function mapApiPartnershipRows(block: unknown, innIndex: number): PartnershipRowType[] {
  const o = asRecord(block);
  const arr = o.partnerships;
  if (!Array.isArray(arr)) return [];
  return arr.map((raw, i) => {
    const p = asRecord(raw);
    const b1 = asRecord(p.batter_1);
    const b2 = asRecord(p.batter_2);
    const s1 = asRecord(p.batter_1_score);
    const s2 = asRecord(p.batter_2_score);
    const sc = asRecord(p.score);
    const k1 = str(p.batter_1_key);
    const k2 = str(p.batter_2_key);
    const n1 = str(b1.name) || str(b1.jersey_name) || k1 || "—";
    const n2 = str(b2.name) || str(b2.jersey_name) || k2 || "—";
    const runsStr = sc.runs != null ? String(sc.runs) : "—";
    const ballsStr = sc.balls != null ? String(sc.balls) : "—";
    const text = [runsStr !== "—" && ballsStr !== "—" ? `${runsStr} (${ballsStr})` : runsStr, n1, n2]
      .filter(Boolean)
      .join(" · ");
    let p1r = num(s1.runs);
    let p1b = num(s1.balls);
    let p2r = num(s2.runs);
    let p2b = num(s2.balls);
    const totalR = num(sc.runs);
    const totalB = num(sc.balls);
    if (totalR != null) {
      if (p1r != null && p2r == null) p2r = Math.max(0, totalR - p1r);
      else if (p2r != null && p1r == null) p1r = Math.max(0, totalR - p2r);
    }
    if (totalB != null) {
      if (p1b != null && p2b == null) p2b = Math.max(0, totalB - p1b);
      else if (p2b != null && p1b == null) p1b = Math.max(0, totalB - p2b);
    }
    return {
      id: `api-ps-${innIndex}-${p.index ?? i}-${k1}-${k2}`,
      text: text || JSON.stringify(p),
      player1Name: n1,
      player2Name: n2,
      player1Key: k1 || undefined,
      player2Key: k2 || undefined,
      runs: runsStr,
      balls: ballsStr,
      player1Runs: p1r,
      player1Balls: p1b,
      player2Runs: p2r,
      player2Balls: p2b,
    };
  });
}

function mergePlayersFromApiBlocks(
  blocks: unknown[],
  basePlayers: PlayerData[],
): PlayerData[] {
  const byKey = new Map<string, PlayerData>();
  for (const pl of basePlayers) {
    const k = str(pl.key ?? (pl as Record<string, unknown>).player_key);
    if (k) byKey.set(k, { ...pl, key: k });
  }
  for (const block of blocks) {
    const o = asRecord(block);
    const arr = o.partnerships;
    if (!Array.isArray(arr)) continue;
    for (const raw of arr) {
      const p = asRecord(raw);
      const pairs: [string, Record<string, unknown>][] = [
        [str(p.batter_1_key), asRecord(p.batter_1)],
        [str(p.batter_2_key), asRecord(p.batter_2)],
      ];
      for (const [key, bt] of pairs) {
        if (!key) continue;
        const pic = str(bt.profile_pic);
        const name = str(bt.name) || str(bt.jersey_name) || key;
        const prev = byKey.get(key);
        if (prev) {
          if (pic && !str((prev as Record<string, unknown>).image_url)) {
            byKey.set(key, { ...prev, name: str(prev.name) || name, image_url: pic });
          }
        } else {
          byKey.set(key, { key, name, image_url: pic || undefined });
        }
      }
    }
  }
  return Array.from(byKey.values());
}

export function PartnershipsTab({
  match,
  scoreCard,
}: {
  match: LiveMatch;
  scoreCard?: CurrentScoreCardData;
}) {
  const matchKey = match?.id ?? "";

  const { data: partnershipsRaw, isLoading, isError } = useGetAllMatchPartnershipsQuery(
    matchKey,
    { skip: !matchKey },
  );

  const inningsBlocks = useMemo(
    () => normalizePartnershipsPayload(partnershipsRaw),
    [partnershipsRaw],
  );

  const meta = useMemo(() => {
    const emptyPlayers = scoreCard?.players ?? [];

    if (inningsBlocks && inningsBlocks.length > 0) {
      const firstRows = mapApiPartnershipRows(inningsBlocks[0], 0);
      const secondRows =
        inningsBlocks.length > 1 ? mapApiPartnershipRows(inningsBlocks[1], 1) : [];
      const firstLabel = `${teamChipLabel(inningsBlocks[0])} (1st Inn)`;
      const secondLabel =
        inningsBlocks.length > 1 ? `${teamChipLabel(inningsBlocks[1])} (2nd Inn)` : "";
      const showToggle = inningsBlocks.length > 1;
      const playersForRows = mergePlayersFromApiBlocks(inningsBlocks, emptyPlayers);
      return {
        source: "api" as const,
        firstRows,
        secondRows,
        firstLabel,
        secondLabel,
        showToggle,
        playersForRows,
      };
    }

    if (!scoreCard) {
      return {
        source: "none" as const,
        firstRows: [] as PartnershipRowType[],
        secondRows: [] as PartnershipRowType[],
        firstLabel: "",
        secondLabel: "",
        showToggle: false,
        playersForRows: emptyPlayers,
      };
    }

    const chron = getChronologicalInnings(scoreCard);
    const players = scoreCard.players ?? [];
    const { firstLetter, secondLetter } = chron;
    const firstRows = getPartnershipRows(chron.first, players).map((r) => ({
      ...r,
      id: `${r.id}-${firstLetter}`,
    }));
    const secondRows = getPartnershipRows(chron.second, players).map((r) => ({
      ...r,
      id: `${r.id}-${secondLetter}`,
    }));
    const firstLabel = `${getTeamLabelForInnings(chron.first, match)} (1st Inn)`;
    const secondLabel = `${getTeamLabelForInnings(chron.second, match)} (2nd Inn)`;
    const showToggle =
      inningHasScorecardContent(chron.second) || secondRows.length > 0;
    return {
      source: "scorecard" as const,
      firstRows,
      secondRows,
      firstLabel,
      secondLabel,
      showToggle,
      playersForRows: players,
    };
  }, [inningsBlocks, scoreCard, match]);

  const [inningsPick, setInningsPick] = useState<"first" | "second">("first");

  const secondLen = meta.secondRows.length;
  const firstLen = meta.firstRows.length;

  useEffect(() => {
    if (secondLen > 0) {
      setInningsPick("second");
    } else {
      setInningsPick("first");
    }
  }, [scoreCard?.match_key, inningsBlocks, secondLen, firstLen]);

  if (isLoading && meta.source === "none" && !firstLen && !secondLen) {
    return (
      <View style={[styles.emptyCard, { paddingVertical: 28 }]}>
        <ActivityIndicator size="small" />
        <Text style={[styles.emptyBody, { marginTop: 12 }]}>Loading partnerships…</Text>
      </View>
    );
  }

  if (isError && meta.source === "none") {
    return (
      <View style={styles.emptyCard}>
        <Text style={styles.emptyTitle}>Could not load partnerships</Text>
        <Text style={styles.emptyBody}>Pull to refresh or try again in a moment.</Text>
      </View>
    );
  }

  if (!scoreCard && meta.source === "none") {
    return (
      <View style={styles.emptyCard}>
        <Text style={styles.emptyTitle}>No partnerships yet</Text>
        <Text style={styles.emptyBody}>
          Open this tab when the match has started, or wait for partnership stats to load.
        </Text>
      </View>
    );
  }

  if (!meta.firstRows.length && !meta.secondRows.length) {
    return (
      <View style={styles.emptyCard}>
        <Text style={styles.emptyTitle}>No partnerships yet</Text>
        <Text style={styles.emptyBody}>
          No partnership data for this match yet.
        </Text>
      </View>
    );
  }

  const rows = inningsPick === "first" ? meta.firstRows : meta.secondRows;

  return (
    <View style={styles.card}>
      {meta.showToggle ? (
        <View style={styles.inningsSegOuter}>
          <Pressable
            style={[
              styles.inningsSegBtn,
              inningsPick === "first" && styles.inningsSegBtnOn,
            ]}
            onPress={() => setInningsPick("first")}
          >
            <Text
              style={[
                styles.inningsSegTxt,
                inningsPick === "first" && styles.inningsSegTxtOn,
              ]}
              numberOfLines={1}
            >
              {meta.firstLabel}
            </Text>
          </Pressable>
          <Pressable
            style={[
              styles.inningsSegBtn,
              inningsPick === "second" && styles.inningsSegBtnOn,
            ]}
            onPress={() => setInningsPick("second")}
          >
            <Text
              style={[
                styles.inningsSegTxt,
                inningsPick === "second" && styles.inningsSegTxtOn,
              ]}
              numberOfLines={1}
            >
              {meta.secondLabel}
            </Text>
          </Pressable>
        </View>
      ) : null}

      {!rows.length ? (
        <Text style={styles.emptyBody}>No partnerships recorded for this innings.</Text>
      ) : (
        rows.map((row, idx) => (
          <View key={`ps-${idx}-${row.id}`}>
            {idx > 0 ? <View style={styles.psDivider} /> : null}
            <PartnershipRow row={row} players={meta.playersForRows} />
          </View>
        ))
      )}
    </View>
  );
}
