import React, { useMemo, useState } from "react";
import { Image, ImageResizeMode, ImageStyle, StyleProp } from "react-native";
import { ICC_FLAGS } from "../HomeDummy";

const DUMMY_FLAG = require("../../../../assets/Images/dummy-flag.webp");

type Props = {
  /** API `team.flag_image` / logo URL when present */
  flagUri?: string;
  /**
   * When the remote URL is missing or fails, use FlagCDN via `flagUrlForCode`
   * (e.g. `ENG-W` → England). Pass `LiveMatch.team*.code` or `alternate_code`.
   */
  fallbackCode?: string;
  style: StyleProp<ImageStyle>;
  /** Default `cover`; use `contain` when you need the full crest/logo visible (e.g. tables). */
  resizeMode?: ImageResizeMode;
};

function normalizeCodeForFlagLookup(raw: string): string {
  const c = raw.trim().toUpperCase().replace(/-W$/i, "");
  const alias: Record<string, string> = {
    RSA: "ZA",
    SA: "ZA",
    IND: "IN",
    AUS: "AU",
    PAK: "PK",
    SL: "LK",
    BAN: "BD",
    AFG: "AF",
    NED: "NED",
    NET: "NED",
    HOL: "NED",
    SCO: "GB",
    IRE: "IE",
    UAE: "AE",
    USA: "US",
    ZIM: "ZW",
    NEP: "NP",
    OMA: "OM",
    KUW: "KW",
    QAT: "QA",
  };
  return alias[c] ?? c;
}

function fallbackUriFromCode(code: string): string | undefined {
  const k = normalizeCodeForFlagLookup(code);
  if (!k) return undefined;
  const url = (ICC_FLAGS as Record<string, string>)[k];
  return url;
}

/**
 * Prefer remote logo/flag from API; on failure or missing URL, use FlagCDN from `fallbackCode`.
 */
export function TeamFlagImage({
  flagUri,
  fallbackCode,
  style,
  resizeMode = "cover",
}: Props) {
  const trimmed = flagUri?.trim();
  const code = fallbackCode?.trim();
  const cdnUri = useMemo(
    () => (code ? fallbackUriFromCode(code) : undefined),
    [code],
  );

  const [failedPrimary, setFailedPrimary] = useState(false);
  const [failedFallback, setFailedFallback] = useState(false);

  if (trimmed && !failedPrimary) {
    return (
      <Image
        source={{ uri: trimmed }}
        style={style}
        resizeMode={resizeMode}
        onError={() => setFailedPrimary(true)}
      />
    );
  }

  if (cdnUri && !failedFallback) {
    return (
      <Image
        source={{ uri: cdnUri }}
        style={style}
        resizeMode={resizeMode}
        onError={() => setFailedFallback(true)}
      />
    );
  }

  return (
    <Image source={DUMMY_FLAG} style={style} resizeMode={resizeMode} />
  );
}
