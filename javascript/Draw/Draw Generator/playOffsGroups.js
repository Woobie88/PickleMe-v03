/**
 * ============================================================
 * PLAYOFFS: Groups
 *
 * Handles playoffs for groups such as Doubles Pro & Rx3 Sports
 * where the team ranking determines the grouping that advnace to
 * playoffs. Options include 1, 2, 3 & 4 round playoffs, similar
 * to individual playoff structure.
 * ============================================================
 */
function generatePlayoffGroupsFinalRound(roundsValue, payload, roundNumber, eventId, drawVersion, userEmail) {
  // --- Determine active event record --- //
  const activeEvent = payload.events.find(
    e => String(e.EventID) === String(payload.activeEventId)
  );
  if (!activeEvent) return [];

  // --- Get the current team numbers --- //
  const teams = getActiveEventTeams(payload);
  console.log('The teams are', teams);

  // --- Get results by team --- //
  const existingMatches = window.cachedUserUniverse.draw || [];
  console.log('Existing draw has', existingMatches.length, 'matches');

  const allTeamStats = teams.map(t => ({
    teamNumber: t,
    stats: calculateTeamStats(t, existingMatches)
  }));

  const ladderScoringMode = activeEvent.LadderScoring || 'Margin';
  console.log('The ladder scoring is', ladderScoringMode);

  // --- Metrics per team --- //
  const calcMetrics = stats => {
    const totalPoints = stats.pointsFor + stats.pointsAgainst;
    const totalExp = stats.expPointsFor + stats.expPointsAgainst;
    return {
      wins: stats.games > 0 ? (stats.wins / stats.games) * 100 : 0,
      margin: totalPoints > 0 ? (stats.pointsFor / totalPoints) * 100 : 0,
      overs: totalPoints > 0 && totalExp > 0
        ? ((stats.pointsFor / totalPoints) - (stats.expPointsFor / totalExp)) * 100
        : 0
    };
  };

  // --- Team rankings based on ladder scoring method --- //
  const ranked = allTeamStats
    .map(t => ({ ...t, metrics: calcMetrics(t.stats) }))
    .sort((a, b) => {
      if (ladderScoringMode === 'Overs') {
        return (b.metrics.overs - a.metrics.overs) ||
               (b.metrics.margin - a.metrics.margin) ||
               (b.metrics.wins - a.metrics.wins);
      }
      if (ladderScoringMode === 'Margin') {
        return (b.metrics.margin - a.metrics.margin) ||
               (b.metrics.wins - a.metrics.wins);
      }
      return (b.metrics.wins - a.metrics.wins) ||
             (b.metrics.margin - a.metrics.margin);
    });

  console.table(ranked.map((t, i) => ({ rank: i + 1, teamNumber: t.teamNumber, ...t.metrics })));

  // --- Courts active during final series --- //
  const courtsCount = Math.min(
    parseInt(activeEvent.NumberofCourts) || 1,
    Math.floor(ranked.length / 2)
  );
  console.log('The courts are', courtsCount);

  // --- Build play off schedule based on selected format of 1 or 2 rounds --- //
  const playoffStartRound = roundNumber;
  let newMatches = [];

  if (Number(roundsValue) === 1) {
    return generatePlayoffOneRoundGroup(payload, roundNumber, courtsCount, ranked, eventId, drawVersion, userEmail);
  } else if (Number(roundsValue) === 2) {
    return generatePlayoffTwoRoundGroup(payload, roundNumber, courtsCount, ranked, eventId, drawVersion, userEmail);
  }
  return [];
}

// *** Get the distinct Team values for the active event's current player version *** //
function getActiveEventTeams(payload) {
  const activeEvent = payload.events.find(
    e => String(e.EventID) === String(payload.activeEventId)
  );
  if (!activeEvent) return [];

  const teams = payload.players
    .filter(p =>
      String(p.EventID) === String(activeEvent.EventID) &&
      String(p.PlayerVersion) === String(activeEvent.CurrentPlayerVersion) &&
      p.playerExclude !== 'Yes'
    )
    .map(p => p.Team)
    .filter(t => t !== null && t !== undefined && t !== '');

  return [...new Set(teams)].sort((a, b) => Number(a) - Number(b));
}

// ---------- 1 ROUND: FINAL ONLY ----------
// *** Playoff: one round, adjacent ranked teams meet on each court *** //
function generatePlayoffOneRoundGroup(payload, roundNumber, courtsCount, ranked, eventId, drawVersion, userEmail) {
  const activeEvent = payload.events.find(
    e => String(e.EventID) === String(payload.activeEventId)
  );

  // Top 2 players by DUPR for a team (current player version, excluding excluded players)
  const getTeamPair = teamNumber => payload.players
    .filter(p =>
      String(p.EventID) === String(eventId) &&
      String(p.PlayerVersion) === String(activeEvent.CurrentPlayerVersion) &&
      String(p.Team) === String(teamNumber) &&
      p.playerExclude !== 'Yes'
    )
    .sort((a, b) => (parseFloat(b.DUPR) || 0) - (parseFloat(a.DUPR) || 0))
    .slice(0, 2);

  const matches = [];

  for (let c = 0; c < courtsCount; c++) {
    const courtTeams = ranked.slice(c * 2, c * 2 + 2);

    if (courtTeams.length < 2) {
      console.log(`Eliminated (not enough teams for a full court): ${courtTeams.map(t => t.teamNumber).join(', ')}`);
      break;
    }

    const teamA = getTeamPair(courtTeams[0].teamNumber);
    const teamB = getTeamPair(courtTeams[1].teamNumber);

    if (teamA.length < 2 || teamB.length < 2) {
      console.log(`Court ${c + 1} skipped: team ${courtTeams[0].teamNumber} has ${teamA.length}, team ${courtTeams[1].teamNumber} has ${teamB.length} eligible players`);
      continue;
    }

    matches.push(buildMatchRecord(
      { teamA, teamB, court: c + 1 },
      c, roundNumber, eventId, drawVersion, userEmail, "Final"
    ));
  }

  console.log('The matches are', matches);

  return matches;
}

// ---------- 2 ROUNDS: ELIMINATION (round 1 of 2) ----------

// *** Playoff: two rounds, round 1 (elimination) *** //
// --- Byes: top ranked team first, then from the bottom working backwards --- //
// --- Remaining teams meet top v bottom (e.g. 2v7, 3v6, 4v5) --- //
// function generatePlayoffTwoRoundGroup(payload, roundNumber, courtsCount, ranked, eventId, drawVersion, userEmail) {
//   const activeEvent = payload.events.find(
//     e => String(e.EventID) === String(payload.activeEventId)
//   );

//   // Top 2 players by DUPR for a team (current player version, excluding excluded players)
//   const getTeamPair = teamNumber => payload.players
//     .filter(p =>
//       String(p.EventID) === String(eventId) &&
//       String(p.PlayerVersion) === String(activeEvent.CurrentPlayerVersion) &&
//       String(p.Team) === String(teamNumber) &&
//       p.playerExclude !== 'Yes'
//     )
//     .sort((a, b) => (parseFloat(b.DUPR) || 0) - (parseFloat(a.DUPR) || 0))
//     .slice(0, 2);

//   // --- Work out which teams have a bye and which play --- //
//   const teamsNeeded = courtsCount * 2;
//   const excess = ranked.length - teamsNeeded;

//   let byeTeams = [];
//   let playingTeams = ranked;

//   if (excess > 0) {
//     // Top ranked team gets the first bye, then take teams from the bottom working backwards
//     const bottomOut = excess > 1 ? ranked.slice(ranked.length - (excess - 1)).reverse() : [];
//     byeTeams = [ranked[0], ...bottomOut];
//     playingTeams = ranked.filter(t => !byeTeams.includes(t));   // keeps ranking order
//   }

//   console.log('Teams on bye:', byeTeams.map(t => t.teamNumber));
//   console.log('Teams playing:', playingTeams.map(t => t.teamNumber));

//   // --- Build the matches: best remaining v worst remaining --- //
//   const matches = [];

//   for (let c = 0; c < courtsCount; c++) {
//     const higher = playingTeams[c];
//     const lower = playingTeams[playingTeams.length - 1 - c];

//     if (!higher || !lower || higher === lower) {
//       console.log(`Court ${c + 1}: not enough teams for a full court`);
//       break;
//     }

//     const teamA = getTeamPair(higher.teamNumber);
//     const teamB = getTeamPair(lower.teamNumber);

//     if (teamA.length < 2 || teamB.length < 2) {
//       console.log(`Court ${c + 1} skipped: team ${higher.teamNumber} has ${teamA.length}, team ${lower.teamNumber} has ${teamB.length} eligible players`);
//       continue;
//     }

//     matches.push(buildMatchRecord(
//       { teamA, teamB, court: c + 1 },
//       c, roundNumber, eventId, drawVersion, userEmail, "Elimination Final"
//     ));
//   }

//   console.log('The matches are', matches);

//   return matches;
// }

// =====================================================================
// TWO-ROUND PLAYOFF: shared helpers, elimination (round 1), final (round 2)
// Nothing here is tied to a number of courts or teams.
// =====================================================================


// ---------- SHARED HELPERS ----------

// Byes: top ranked team first, then from the bottom working backwards.
// Returns the bye teams (in bye order) and the playing teams (in ranking order).
function splitByes(ranked, courtsCount) {
  const excess = ranked.length - courtsCount * 2;
  if (excess <= 0) return { byeTeams: [], playingTeams: ranked, excess: 0 };

  const bottomOut = excess > 1 ? ranked.slice(ranked.length - (excess - 1)).reverse() : [];
  const byeTeams = [ranked[0], ...bottomOut];
  const playingTeams = ranked.filter(t => !byeTeams.includes(t));   // keeps ranking order

  return { byeTeams, playingTeams, excess };
}

// Returns a function: teamNumber -> top 2 players by DUPR
// (current player version, excluding excluded players)
function makeGetTeamPair(payload, eventId) {
  const activeEvent = payload.events.find(
    e => String(e.EventID) === String(payload.activeEventId)
  );

  return teamNumber => payload.players
    .filter(p =>
      String(p.EventID) === String(eventId) &&
      String(p.PlayerVersion) === String(activeEvent.CurrentPlayerVersion) &&
      String(p.Team) === String(teamNumber) &&
      p.playerExclude !== 'Yes'
    )
    .sort((a, b) => (parseFloat(b.DUPR) || 0) - (parseFloat(a.DUPR) || 0))
    .slice(0, 2);
}

// Builds a match record for a pair of teams, or returns null if a team is short of players
function buildMatchFromTeams(higher, lower, courtIndex, getTeamPair, roundNumber, eventId, drawVersion, userEmail, label) {
  const teamA = getTeamPair(higher.teamNumber);
  const teamB = getTeamPair(lower.teamNumber);

  if (teamA.length < 2 || teamB.length < 2) {
    console.log(`Court ${courtIndex + 1} skipped: team ${higher.teamNumber} has ${teamA.length}, team ${lower.teamNumber} has ${teamB.length} eligible players`);
    return null;
  }

  return buildMatchRecord(
    { teamA, teamB, court: courtIndex + 1 },
    courtIndex, roundNumber, eventId, drawVersion, userEmail, label
  );
}


// ---------- 2 ROUNDS: ELIMINATION (round 1 of 2) ----------

// Each strategy takes the ordered list of playing teams and returns [higher, lower] pairs
const PAIRING_STRATEGIES = {
  // 2v7, 3v6, 4v5 (best v worst)
  topVsBottom: teams => {
    const pairs = [];
    for (let i = 0; i < Math.floor(teams.length / 2); i++) {
      pairs.push([teams[i], teams[teams.length - 1 - i]]);
    }
    return pairs;
  },

  // 2v3, 4v5, 6v7 (neighbours in the rankings)
  adjacent: teams => {
    const pairs = [];
    for (let i = 0; i + 1 < teams.length; i += 2) {
      pairs.push([teams[i], teams[i + 1]]);
    }
    return pairs;
  }
};

// pairingMode: 'adjacent' | 'topVsBottom' | or your own function (teams) => [[higher, lower], ...]
function generatePlayoffTwoRoundGroup(
  payload, roundNumber, courtsCount, ranked, eventId, drawVersion, userEmail,
  pairingMode = 'adjacent'
) {
  const getTeamPair = makeGetTeamPair(payload, eventId);
  const { byeTeams, playingTeams } = splitByes(ranked, courtsCount);

  console.log('Teams on bye:', byeTeams.map(t => t.teamNumber));
  console.log('Teams playing:', playingTeams.map(t => t.teamNumber));

  const pairTeams = typeof pairingMode === 'function'
    ? pairingMode
    : PAIRING_STRATEGIES[pairingMode];

  if (!pairTeams) {
    throw new Error(`Unknown pairing mode: ${pairingMode}`);
  }

  // Never use more pairs than there are courts
  const pairs = pairTeams(playingTeams).slice(0, courtsCount);

  const matches = [];
  pairs.forEach(([higher, lower], c) => {
    const match = buildMatchFromTeams(
      higher, lower, c, getTeamPair, roundNumber, eventId, drawVersion, userEmail, "Elimination Final"
    );
    if (match) matches.push(match);
  });

  console.log('The elimination matches are', matches);
  return matches;
}


// ---------- 2 ROUNDS: FINAL (round 2 of 2) ----------

// Slot layout, built by rule: winner stays on their court, loser moves down one court.
// Court 1: bye team v winner 1 | Court 2: winner 2 v loser 1 | Court 3: loser 2 v winner 3 ...
// The loser of the last court has no slot, so they sit out.
function buildFinalSlots(courtsCount) {
  const slots = [];
  for (let c = 1; c <= courtsCount; c++) {
    const incoming = c === 1 ? 'bye' : `loser:${c - 1}`;
    const winner = `winner:${c}`;
    slots.push(c % 2 === 1 ? [incoming, winner] : [winner, incoming]);   // alternate sides to match your layout
  }
  return slots;
}

// Who sits out first when there are extra byes:
// loser last court, winner last court, loser court n-1, winner court n-1, ...
function buildSitOutOrder(courtsCount) {
  const order = [];
  for (let c = courtsCount; c >= 1; c--) {
    order.push(`loser:${c}`, `winner:${c}`);
  }
  return order;
}

// round1Results: [{ court: 1, winner: <teamNumber>, loser: <teamNumber> }, ...]
// options: { slots, sitOutOrder } to override the layout or the drop order
function generatePlayoffTwoRoundFinal(
  payload, roundNumber, courtsCount, ranked, round1Results, eventId, drawVersion, userEmail,
  options = {}
) {
  const slots = options.slots || buildFinalSlots(courtsCount);
  const sitOutOrder = options.sitOutOrder || buildSitOutOrder(courtsCount);
  const getTeamPair = makeGetTeamPair(payload, eventId);

  const { byeTeams, excess } = splitByes(ranked, courtsCount);
  const findTeam = n => ranked.find(t => String(t.teamNumber) === String(n));

  // --- Resolve every slot to a team --- //
  const assigned = new Map();
  round1Results.forEach(r => {
    assigned.set(`winner:${r.court}`, findTeam(r.winner));
    assigned.set(`loser:${r.court}`, findTeam(r.loser));
  });

  // Top bye team takes the open slot; with no byes, the last court's loser wraps round to it
  assigned.set('bye', byeTeams[0] || assigned.get(`loser:${courtsCount}`));

  // Extra byes replace the sit-outs, in drop order
  // (a sit-out with no slot, e.g. loser of the last court, needs no replacement)
  const slotKeys = new Set(slots.flat());
  const sitOuts = sitOutOrder.slice(0, excess);
  const vacated = sitOuts.filter(k => slotKeys.has(k));
  const fillers = byeTeams.slice(1);

  if (vacated.length !== fillers.length) {
    console.warn('Vacated slots and extra bye teams do not match', {
      vacated,
      fillers: fillers.map(t => t.teamNumber)
    });
  }
  vacated.forEach((key, i) => assigned.set(key, fillers[i]));

  console.log('Sitting out:', sitOuts.map(k => assigned.get(k)?.teamNumber ?? k));

  // --- Build the matches --- //
  const matches = [];
  slots.forEach(([slotA, slotB], c) => {
    const higher = assigned.get(slotA);
    const lower = assigned.get(slotB);

    if (!higher || !lower) {
      console.log(`Court ${c + 1} skipped: could not resolve ${slotA} / ${slotB}`);
      return;
    }

    const match = buildMatchFromTeams(
      higher, lower, c, getTeamPair, roundNumber, eventId, drawVersion, userEmail, "Final"
    );
    if (match) matches.push(match);
  });

  console.log('The final matches are', matches);
  return matches;
}