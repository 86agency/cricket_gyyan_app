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

  // FOR NON-TEST MATCHES: Format score as "27/2 (5.0)" - just a space
  if (!item.matchFormat?.toLowerCase().includes('test')) {
    // Format scoreA
    if (scoreA && scoreA.includes(' in ')) {
      const parts = scoreA.split(' in ');
      const scorePart = parts[0].trim();
      const oversPart = parts[1]?.trim() || '';
      scoreA = `${scorePart} (${oversPart})`;
    }
    
    // Format scoreB
    if (scoreB && scoreB.includes(' in ')) {
      const parts = scoreB.split(' in ');
      const scorePart = parts[0].trim();
      const oversPart = parts[1]?.trim() || '';
      scoreB = `${scorePart} (${oversPart})`;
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
  useRed?: boolean;
  useBlue?: boolean;
} {
  const resultLine = item.resultMsg?.trim();

  if (resultLine) {
    return { text: resultLine };
  }

  const isTest = item.matchFormat
    ?.toLowerCase()
    .includes("test");

  const playData = (item as any).play;

  const dayNumber =
    playData?.day_number;

  const playStatus =
    item?.playStatus?.trim();

  const leadBy =
    playData?.live?.score?.msg_lead_by?.trim();

  const trailBy =
    playData?.live?.score?.msg_trail_by?.trim();


  /**
   * Find current batting team
   */
  let battingTeamName = "";

  const battingTeam =
    playData?.live?.batting_team;


  if (battingTeam === "a") {
    battingTeamName =
      item.teamA?.short ||
      item.teamA?.name ||
      "";
  }

  if (battingTeam === "b") {
    battingTeamName =
      item.teamB?.short ||
      item.teamB?.name ||
      "";
  }


  /**
   * TEST MATCH
   */
  if (isTest) {

    let text = "";


    // Day
    if (dayNumber) {
      text += `Day ${dayNumber}`;
    }


    // Status
    if (playStatus) {

      const status =
        playStatus.charAt(0).toUpperCase() +
        playStatus.slice(1);

      text += text
        ? `: ${status}`
        : status;
    }


    // Lead
    if (leadBy) {

      text += ` - ${
        battingTeamName
          ? battingTeamName + " "
          : ""
      }lead by ${leadBy}`;
    }


    // Trail
    else if (trailBy) {

      text += ` - ${
        battingTeamName
          ? battingTeamName + " "
          : ""
      }trail by ${trailBy}`;
    }


    if (text.trim()) {
      return {
        text
      };
    }


    // fallback note
    const note =
      item.note?.trim();

    if (note) {
      return { text: note };
    }


    const tossLine =
      item.tossLine?.trim();

    if (tossLine) {
      return {
        text: tossLine,
        useBlue: true
      };
    }
  }


  /**
   * T20 / ODI
   */
  const tossLine =
    item.tossLine?.trim();

  if (tossLine) {
    return {
      text: tossLine,
      useBlue: true
    };
  }


  const note =
    item.note?.trim();

  if (note) {
    return {
      text: note
    };
  }


  if (isMatchLiveOrInPlay(item)) {

    const venue =
      item.venue?.trim();

    if (venue) {
      return {
        text: venue
      };
    }
  }

  // Upcoming with no toss/note/live-venue to show: the "Upcoming" badge
  // at the top of the card already conveys this, so leave the footer
  // note empty instead of repeating "Upcoming Match" here.
  return {
    text: ""
  };
}