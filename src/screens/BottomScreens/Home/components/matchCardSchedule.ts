import type { LiveMatch } from "./LiveMatchCard";

export function isPlaceholderScore(s: string): boolean {
  const t = String(s).trim().toLowerCase();
  if (!t) return true;
  if (t === "-" || t === "—") return true;
  if (t === "0/0" || t === "0") return true;
  return false;
}

export function trimShortDate(groupDateLabel?: string): string {
  if (!groupDateLabel?.trim()) return "";
  return groupDateLabel.trim();
}

/**
 * Right column: real scores when live / available; otherwise schedule date/time
 * for upcoming matches or when run data is missing (home + matches tab cards).
 */
export function getRightColumnText(
  item: LiveMatch,
  team: 'a' | 'b',
): string {
  let scoreA = item.teamA.score;
  let scoreB = item.teamB.score;

  // TEST MATCH HANDLING
  if (item.matchFormat?.toLowerCase().includes('test')) {
    const innings = (item as any)?.play?.innings;

    console.log('🏏 TEST MATCH');
    console.log('📦 INNINGS =>', innings);

    const getScore = (
      inning: any,
      inningName: string,
    ) => {
      if (!inning?.score_str) {
        console.log(`❌ ${inningName} missing`);
        return null;
      }

      const score = inning.score_str
        .split(' in ')[0]
        .trim();

      console.log(
        `📊===== ${inningName} => ${inning.score_str} => ${score}`,
      );

      if (score === '0/0') {
        console.log(
          `⚠️ ${inningName} skipped (0/0)`,
        );
        return null;
      }

      return score;
    };

    if (innings) {
      if (team === 'a') {
        const a1 = getScore(
          innings.a_1,
          'a_1',
        );

        const a2 = getScore(
          innings.a_2,
          'a_2',
        );

        const result = [a1, a2]
          .filter(Boolean)
          .join(' & ');

        console.log(
          '🇦 TEAM A SCORE =>',
          result,
        );

        if (result) {
          return result;
        }
      }

      if (team === 'b') {
        const b1 = getScore(
          innings.b_1,
          'b_1',
        );

        const b2 = getScore(
          innings.b_2,
          'b_2',
        );

        const result = [b1, b2]
          .filter(Boolean)
          .join(' & ');

        console.log(
          '🇧 TEAM B SCORE =>',
          result,
        );

        if (result) {
          return result;
        }
      }
    }

    // fallback
    scoreA = scoreA.split(' / in ')[0].trim();
    scoreB = scoreB.split(' / in ')[0].trim();
  }

  // FOR NON-TEST MATCHES: Replace "in" with "-" in score display
  if (!item.matchFormat?.toLowerCase().includes('test')) {
    // Check if score contains " in " and replace with " - "
    if (scoreA && scoreA.includes(' in ')) {
      scoreA = scoreA.replace(' in ', ' - ');
    }
    if (scoreB && scoreB.includes(' in ')) {
      scoreB = scoreB.replace(' in ', ' - ');
    }
  }

  const api = (item.apiStatus ?? '').toLowerCase();

  if (item.live) {
    return team === 'a' ? scoreA : scoreB;
  }

  if (api === 'not_started') {
    const datePart = item.scheduleDateLabel?.trim();
    const timePart = item.startTimeLabel?.trim();

    let when = '';

    if (datePart && timePart) {
      when = `${datePart} · ${timePart}`;
    } else {
      when = datePart || timePart || '';
    }

    if (!when) {
      const g = trimShortDate(item.groupDateLabel);
      when = g && g !== 'SCHEDULED' ? g : '—';
    }

    return team === 'a' ? when : '';
  }

  const bothMissing =
    isPlaceholderScore(scoreA) &&
    isPlaceholderScore(scoreB);

  if (bothMissing) {
    const datePart = item.scheduleDateLabel?.trim();
    const timePart = item.startTimeLabel?.trim();

    let when = '';

    if (datePart && timePart) {
      when = `${datePart} · ${timePart}`;
    } else {
      when = datePart || timePart || '';
    }

    if (!when) {
      const g = trimShortDate(item.groupDateLabel);
      when = g && g !== 'SCHEDULED' ? g : '—';
    }

    return team === 'a' ? when : '';
  }

  const s = team === 'a' ? scoreA : scoreB;

  return isPlaceholderScore(s) ? '' : s;
}

/** Muted styling for date/time in place of scores (home + matches list cards). */
export function isShowingScheduleInsteadOfScores(item: LiveMatch): boolean {
  if (item.live) return false;
  const api = (item.apiStatus ?? "").toLowerCase();
  if (api === "not_started") return true;
  return (
    isPlaceholderScore(item.teamA.score) &&
    isPlaceholderScore(item.teamB.score)
  );
}

/**
 * Match detail: hide scorecard/commentary feeds and show a single "not played" state.
 * Treats explicit `not_started`, finished-with-result, or live matches as excluded; otherwise
 * falls back to "no scores yet" when both team scores are placeholders.
 */
export function isMatchNotYetPlayed(item: LiveMatch): boolean {
  console.log('isMatchNotYetPlayed - item:', item);
  
  if (item.live) return false;
  if (item.resultMsg?.trim()) return false;
  const api = (item.apiStatus ?? "").toLowerCase();
  if (api === "not_started") return true;
  if (
    api === "completed" ||
    api === "finished" ||
    api === "started" ||
    api === "live"
  ) {
    return false;
  }
  return (
    isPlaceholderScore(item.teamA.score) && isPlaceholderScore(item.teamB.score)
  );
}

function isMatchLiveOrInPlay(item: LiveMatch): boolean {
  if (item.live) return true;
  const api = (item.apiStatus ?? "").toLowerCase();
  return api === "live" || api === "started" || api === "in_play";
}

/**
 * Home live card footer: `result.msg` when completed; else `note`;
 * for live / started / in_play → **venue** when no note; else **not started** (red) for upcoming.
 */
export function getHomeCardNoteFooter(item: LiveMatch): {
  text: string;
  /** Legacy red banner (unused when `useBlue` is set). */
  useRed?: boolean;
  /** Upcoming match — blue label on home card. */
  useBlue?: boolean;
} {
  const resultLine = item.resultMsg?.trim();
  if (resultLine) {
    return { text: resultLine };
  }

  const isTest = item.matchFormat?.toLowerCase().includes("test");

  console.log("tes-------" , item)
  
  // Get play data
  const playData = (item as any).play;
  const dayNumber = playData?.day_number;
  const playStatus = playData?.play_status?.trim();



  // FOR TEST MATCHES ONLY
  if (isTest) {
    // Priority 1: If play_status exists, show it with Day X
    if (playStatus) {
      // Format the status - capitalize first letter
      const formattedStatus = playStatus.charAt(0).toUpperCase() + playStatus.slice(1);
      
      if (dayNumber) {
        const displayText = `Day ${dayNumber} • ${formattedStatus}`;
        console.log('✅ TEST match with play_status:', displayText);
        return { text: displayText };
      }
      console.log('✅ TEST match with play_status (no day):', formattedStatus);
      return { text: formattedStatus };
    }

    // Priority 2: Fallback to note
    const n = item.note?.trim();
    if (dayNumber) {
      const dayLabel = `Day ${dayNumber}`;
      if (n && !n.toLowerCase().includes(dayLabel.toLowerCase())) {
        const displayText = `${dayLabel} • ${n}`;
        console.log('✅ TEST match with note:', displayText);
        return { text: displayText };
      }
      console.log('✅ TEST match with day only:', dayLabel);
      return { text: n || dayLabel };
    }
    if (n) {
      console.log('✅ TEST match with note only:', n);
      return { text: n };
    }

    // Priority 3: Fallback to toss line
    const tossLine = item.tossLine?.trim();
    if (tossLine) {
      console.log('✅ TEST match with toss:', tossLine);
      return { text: tossLine, useBlue: true };
    }
  } else {
    // Original priority for other formats: Toss > Note
    const tossLine = item.tossLine?.trim();
    if (tossLine) {
      return { text: tossLine, useBlue: true };
    }
    const n = item.note?.trim();
    if (n) {
      return { text: n };
    }
  }

  if (isMatchLiveOrInPlay(item)) {
    const v = item.venue?.trim();
    if (v) {
      return { text: v };
    }
    return { text: "" };
  }
  return { text: "Upcoming", useBlue: true };
}