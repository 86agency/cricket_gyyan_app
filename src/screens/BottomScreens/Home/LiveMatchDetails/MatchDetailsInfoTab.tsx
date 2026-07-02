import React, { useMemo } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { Colors } from "../../../../Theme/colors";
import type { LiveMatch } from "../components/LiveMatchCard";
import type { CurrentScoreCardData } from "../../../../utils/types";

type Row = { label: string; value: string };

function ordinalDay(n: number): string {
  const v = n % 100;
  if (v >= 11 && v <= 13) return `${n}th`;
  switch (n % 10) {
    case 1:
      return `${n}st`;
    case 2:
      return `${n}nd`;
    case 3:
      return `${n}rd`;
    default:
      return `${n}th`;
  }
}

/** Same epoch rules as `mapMixedMatchToLiveMatch` (seconds vs ms). */
function toEpochMs(raw: unknown): number | null {
  if (raw == null || raw === "") return null;
  if (typeof raw === "number" && Number.isFinite(raw)) {
    return raw >= 1e12 ? raw : raw * 1000;
  }
  const s = String(raw).trim();
  if (/^\d+(\.\d+)?$/.test(s)) {
    const n = Number(s);
    if (!Number.isFinite(n) || n <= 0) return null;
    return n >= 1e12 ? n : n * 1000;
  }
  const t = new Date(s).getTime();
  return Number.isNaN(t) ? null : t;
}

function readNested(
  obj: Record<string, unknown> | null | undefined,
  keys: string[],
): unknown {
  let cur: unknown = obj;
  for (const k of keys) {
    if (cur == null || typeof cur !== "object") return undefined;
    cur = (cur as Record<string, unknown>)[k];
  }
  return cur;
}

function strFrom(
  detail: Record<string, unknown> | null,
  ...candidates: (string | string[])[]
): string {
  if (!detail) return "";
  for (const c of candidates) {
    const path = Array.isArray(c) ? c : [c];
    const v = readNested(detail, path);
    if (v == null) continue;
    /**
     * Only accept primitives — otherwise `String(v)` of an object becomes
     * the literal `"[object Object]"`, which is what was bleeding into rows
     * like TOSS when the detail payload nests a structured `toss` object.
     */
    const t = typeof v;
    if (t !== "string" && t !== "number" && t !== "boolean") continue;
    const s = String(v).trim();
    if (s) return s;
  }
  return "";
}

function personNameFromOfficial(x: unknown): string {
  if (x == null) return "";
  if (typeof x === "string") return x.trim();
  if (typeof x === "object") {
    const o = x as Record<string, unknown>;
    return String(o.name ?? o.legal_name ?? "").trim();
  }
  return String(x).trim();
}

function umpiresObject(detail: Record<string, unknown> | null): Record<string, unknown> | null {
  if (!detail) return null;
  const u = detail.umpires;
  if (u != null && typeof u === "object" && !Array.isArray(u)) {
    return u as Record<string, unknown>;
  }
  return null;
}

/** On-field umpires: API `umpires.match_umpires[]` or legacy flat arrays. */
function formatUmpires(detail: Record<string, unknown> | null): string {
  if (!detail) return "";
  const nested = umpiresObject(detail);
  if (nested) {
    const onField = nested.match_umpires ?? nested.on_field_umpires;
    if (Array.isArray(onField)) {
      const s = onField.map(personNameFromOfficial).filter(Boolean).join(", ");
      if (s) return s;
    }
  }
  const raw =
    detail.match_umpires ??
    readNested(detail, ["officials", "umpires"]);
  if (Array.isArray(raw)) {
    return raw
      .map((x) => {
        if (x == null) return "";
        if (typeof x === "string") return x.trim();
        if (typeof x === "object" && "name" in (x as object)) {
          return String((x as { name?: string }).name ?? "").trim();
        }
        return String(x).trim();
      })
      .filter(Boolean)
      .join(", ");
  }
  if (typeof detail.umpires === "string") return String(detail.umpires).trim();
  return "";
}

function formatWeather(detail: Record<string, unknown> | null): string {
  if (!detail) return "";
  const w = detail.weather;
  if (w == null) return "";
  const s = String(w).trim();
  if (!s) return "";
  return s.replace(/\|/g, " · ");
}

function formatReserveUmpires(detail: Record<string, unknown> | null): string {
  const nested = umpiresObject(detail);
  if (!nested) return "";
  const r = nested.reserve_umpires;
  if (!Array.isArray(r)) return "";
  return r.map(personNameFromOfficial).filter(Boolean).join(", ");
}

function formatTvUmpires(detail: Record<string, unknown> | null): string {
  const nested = umpiresObject(detail);
  if (!nested) return "";
  const r = nested.tv_umpires;
  if (!Array.isArray(r)) return "";
  return r.map(personNameFromOfficial).filter(Boolean).join(", ");
}

/**
 * STEM/API ships `toss.winner` either as a populated team block, a bare side
 * letter (`"a"` / `"b"`), or — most commonly here — an object whose only
 * useful field is `"0": "a"`/`"0": "b"` (name/code blanked). Resolve to a
 * displayable team name by falling back through the live scorecard.
 */
function sideLetterFromTossEntry(entry: unknown): "a" | "b" | null {
  if (entry == null) return null;
  if (typeof entry === "string") {
    const s = entry.trim().toLowerCase();
    if (s === "a" || s === "b") return s;
    return null;
  }
  if (typeof entry === "object") {
    const o = entry as Record<string, unknown>;
    const candidates: unknown[] = [o["0"], o[0], o.side, o.team_letter, o.letter];
    for (const c of candidates) {
      if (typeof c === "string") {
        const s = c.trim().toLowerCase();
        if (s === "a" || s === "b") return s;
      }
    }
  }
  return null;
}

function teamLabelFromInnings(
  card: CurrentScoreCardData | undefined,
  letter: "a" | "b",
): string {
  const blob = (letter === "a" ? card?.a : card?.b) as
    | Record<string, unknown>
    | undefined;
  if (!blob) return "";
  const pick = (...keys: string[]): string => {
    for (const k of keys) {
      const v = blob[k];
      if (typeof v === "string" && v.trim()) return v.trim();
    }
    return "";
  };
  return pick(
    "alternate_name",
    "name",
    "team_name",
    "full_name",
    "alternate_code",
    "code",
  );
}

export function tossWinnerNameFromScoreCard(
  card: CurrentScoreCardData | undefined,
): string {
  const toss = card?.toss;
  if (!toss) return "";
  const w = toss.winner as Record<string, unknown> | undefined;
  if (w) {
    const direct =
      (typeof w.alternate_name === "string" && w.alternate_name.trim()) ||
      (typeof w.name === "string" && w.name.trim()) ||
      (typeof w.alternate_code === "string" && w.alternate_code.trim()) ||
      (typeof w.code === "string" && w.code.trim()) ||
      "";
    if (direct) return direct;
  }
  const letter =
    sideLetterFromTossEntry(toss.winner) ??
    sideLetterFromTossEntry(toss.called);
  if (letter) {
    const label = teamLabelFromInnings(card, letter);
    if (label) return label;
  }
  return "";
}

export function formatTossLine(
  card: CurrentScoreCardData | undefined,
  detail: Record<string, unknown> | null,
): string {
  const toss = card?.toss;
  const name = tossWinnerNameFromScoreCard(card);
  if (name && toss?.elected) {
    const elected = String(toss.elected).toLowerCase();
    if (elected === "bat") return `${name} won the toss and elected to bat`;
    if (elected === "field" || elected === "bowl") {
      return `${name} won the toss and elected to field`;
    }
    return `${name} won the toss and elected to ${toss.elected}`;
  }

  // Fallback: match-detail payload can provide toss as string/object keys.
  const tossText = strFrom(
    detail,
    "toss",
    "toss_str",
    "toss_text",
    ["otherInfo", "toss"],
    ["matchInfo", "toss"],
  );
  if (tossText) return tossText;

  const winner = strFrom(
    detail,
    "toss_won_by",
    ["toss_winner", "name"],
    ["otherInfo", "toss_winner", "name"],
    ["otherInfo", "toss_won_by"],
  );
  const decisionRaw = strFrom(
    detail,
    "toss_decision",
    "decision",
    ["toss_winner", "decision"],
    ["otherInfo", "toss_decision"],
  );
  if (!winner) return "";
  const decision = decisionRaw.toLowerCase();
  if (!decision) return winner;
  if (decision === "bat") return `${winner} elected to bat`;
  if (decision === "field" || decision === "bowl") {
    return `${winner} elected to field`;
  }
  return `${winner} elected to ${decisionRaw}`;
}

function formatDateTimeLine(
  match: LiveMatch,
  detail: Record<string, unknown> | null,
): string {
  const datePart = match.scheduleDateLabel?.trim();
  const timePart = match.startTimeLabel?.trim();
  if (datePart && timePart) return `${datePart}, ${timePart}`;
  if (datePart) return datePart;
  const raw =
    detail?.start_at ??
    detail?.date ??
    detail?.match_date ??
    detail?.day_time;
  const ms = toEpochMs(raw);
  if (ms == null) return "";
  try {
    const d = new Date(ms);
    if (Number.isNaN(d.getTime())) return "";
    const weekday = d.toLocaleDateString("en-GB", { weekday: "long" });
    const month = d.toLocaleDateString("en-GB", { month: "long" });
    const day = d.getDate();
    const year = d.getFullYear();
    const time = d.toLocaleTimeString("en-GB", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    });
    return `${weekday} ${ordinalDay(day)} ${month} ${year}, ${time}`;
  } catch {
    return "";
  }
}

function venueLine(match: LiveMatch, detail: Record<string, unknown> | null): string {
  const fromMatch = match.venue?.trim();
  if (fromMatch) return fromMatch;
  const v = detail?.venue;
  if (typeof v === "string" && v.trim()) return v.trim();
  if (v && typeof v === "object") {
    const o = v as Record<string, unknown>;
    const name = String(o.name ?? "").trim();
    const city = String(o.city ?? o.town ?? "").trim();
    const country = String(o.country ?? "").trim();
    const parts = [name, [city, country].filter(Boolean).join(", ")].filter(Boolean);
    if (parts.length) return parts.join(", ");
  }
  return strFrom(detail, "venue_name", ["venue", "name"], "stadium", "ground");
}

function seriesLine(match: LiveMatch, detail: Record<string, unknown> | null): string {
  const s = strFrom(
    detail,
    "series_name",
    "series",
    ["tournament", "name"],
    "tournament_name",
    "competition_name",
    "competition",
  );
  if (s) return s;
  return match.cardSubtitle?.trim() || "";
}

function refereeLine(detail: Record<string, unknown> | null): string {
  if (!detail) return "";
  const nested = umpiresObject(detail);
  if (nested) {
    const ref = nested.match_referee;
    if (Array.isArray(ref)) {
      const names = ref.map(personNameFromOfficial).filter(Boolean);
      if (names.length) return names.join(", ");
    }
  }
  return strFrom(detail, "referee", "match_referee", ["officials", "referee"]);
}

/** Prefer match-by-id payload; fill gaps from list card (mixed matches). */
function mergeDetailWithMatch(
  match: LiveMatch,
  detail: Record<string, unknown> | null,
): Record<string, unknown> {
  const base = detail ? { ...detail } : {};
  if (match.weather != null && base.weather == null) {
    base.weather = match.weather;
  }
  if (match.umpires != null && base.umpires == null) {
    base.umpires = match.umpires;
  }
  return base;
}

function matchTitleLine(match: LiveMatch, detail: Record<string, unknown> | null): string {
  const s = strFrom(
    detail,
    "sub_title",
    "short_name",
    "match_number_str",
    "format_label",
  );
  if (s) return s;
  return match.matchInfo?.trim() || "—";
}

function buildRows(
  match: LiveMatch,
  detail: Record<string, unknown> | null,
  scoreCard: CurrentScoreCardData | undefined,
): Row[] {
  const d = mergeDetailWithMatch(match, detail);
  const matchLine = matchTitleLine(match, d);
  const venue = venueLine(match, d);
  const when = formatDateTimeLine(match, d);
  const series = seriesLine(match, d);
  const toss = formatTossLine(scoreCard, d);
  const weather = formatWeather(d);
  const umpires = formatUmpires(d);
  const referee = refereeLine(d);
  const reserve = formatReserveUmpires(d);
  const tv = formatTvUmpires(d);

  const rows: Row[] = [
    { label: "MATCH", value: matchLine || "—" },
    { label: "VENUE", value: venue || "—" },
    { label: "DATE & TIME", value: when || "—" },
    { label: "SERIES", value: series || "—" },
    { label: "WEATHER", value: weather || "—" },
    { label: "TOSS", value: toss || "—" },
    { label: "UMPIRES", value: umpires || "—" },
    { label: "REFEREE", value: referee || "—" },
  ];
  if (reserve) {
    rows.push({ label: "RESERVE UMPIRES", value: reserve });
  }
  if (tv) {
    rows.push({ label: "TV UMPIRE", value: tv });
  }
  return rows;
}

type Props = {
  match: LiveMatch;
  detail: Record<string, unknown> | null;
  scoreCard: CurrentScoreCardData | undefined;
};

export function MatchDetailsInfoTab({ match, detail, scoreCard }: Props) {
  const rows = useMemo(
    () => buildRows(match, detail, scoreCard),
    [match, detail, scoreCard],
  );

  return (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={styles.scrollContent}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Match Details</Text>
        {rows.map((row, index) => (
          <View key={`${row.label}-${index}`} style={styles.section}>
            <Text style={styles.kicker}>{row.label}</Text>
            <Text style={styles.value}>{row.value}</Text>
            {index < rows.length - 1 ? <View style={styles.divider} /> : null}
          </View>
        ))}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 12,
    paddingTop: 8,
    paddingBottom: 28,
  },
  card: {
    backgroundColor: Colors.white,
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: Colors.border,
    paddingHorizontal: 16,
    paddingVertical: 18,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: "800",
    color: Colors.text,
    marginBottom: 4,
  },
  section: {
    paddingTop: 14,
  },
  kicker: {
    fontSize: 11,
    fontWeight: "800",
    color: Colors.textMuted,
    letterSpacing: 0.6,
  },
  value: {
    marginTop: 6,
    fontSize: 14,
    fontWeight: "500",
    color: Colors.text,
    lineHeight: 20,
  },
  divider: {
    marginTop: 14,
    height: StyleSheet.hairlineWidth,
    backgroundColor: "#e5e7eb",
  },
});
