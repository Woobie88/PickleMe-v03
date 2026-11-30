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
  const matches = window.cachedUserUniverse.draw || [];
  console.log('Existing draw has', matches.length, 'matches');

  const allTeamStats = teams.map(t => ({
    teamNumber: t,
    stats: calculateTeamStats(t, matches)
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
  if (Number(roundsValue) === 1) {
    return generatePlayoffOneRoundGroup(payload, roundNumber, courtsCount, ranked, eventId, drawVersion, userEmail);
  }
  else if (Number(roundsValue) === 2) {
    // newMatches = generatePlayoffEliminationRound(payload, roundNumber, courtsCount, ranked, eventId, drawVersion, userEmail);
    // activeEvent.PlayoffEFRound = playoffStartRound;
    // activeEvent.PlayoffFinalRound = playoffStartRound + 1;
    // await window.updateEventFieldInFirestore(activeEventId, 'PlayoffEFRound', playoffStartRound);
    // await window.updateEventFieldInFirestore(activeEventId, 'PlayoffFinalRound', playoffStartRound + 1);
  }

  try {
    await window.saveGeneratedDrawToFirestore(newMatches);
    window.cachedUserUniverse.draw = [...existingMatches, ...newMatches];
    console.log(`Playoffs generated: ${newMatches.length} match(es) starting Round ${playoffStartRound}.`);
    navigateToScreen('draw');
  } catch (err) {
    console.error("Failed to save playoff matches:", err);
    alert("Failed to generate playoff matches — check the console for details.");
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

// ---------- 2 ROUNDS: ELIMINATION FINAL + FINAL ----------
function computePlayoffGroups(rankedPlayers, courtsCount) {
  const n = rankedPlayers.length;
  const base = Math.floor(n / courtsCount);
  const remainder = n % courtsCount;
  const groupSizes = Array.from({ length: courtsCount }, (_, i) => base + (i < remainder ? 1 : 0));

  const groups = [];
  let cursor = 0;
  groupSizes.forEach(size => {
    const group = rankedPlayers.slice(cursor, cursor + size);
    cursor += size;
    const byeCount = Math.max(0, group.length - 4);
    const byes = group.slice(0, byeCount);
    const efPlayers = group.slice(byeCount);
    groups.push({ byes, efPlayers });
  });

  return groups;
}

function generatePlayoffEliminationRoundGroup(payload, roundNumber, courtsCount, ranked, eventId, drawVersion, userEmail) {
  const rankedPlayers = getStandingsRankedPlayers(payload);
  const courtsCount = Math.min(
    parseInt(payload.events.find(e => String(e.EventID) === String(payload.activeEventId)).NumberofCourts) || 1,
    Math.ceil(rankedPlayers.length / 4)
  );

  const groups = computePlayoffGroups(rankedPlayers, courtsCount);
  window.playoffGroupsCache = groups; // needed by the Final-round generator afterward

  const matches = [];
  groups.forEach((group, idx) => {
    if (group.efPlayers.length < 4) return; // shouldn't happen given computePlayoffGroups' logic, safety check
    const courtNumber = idx + 1;
    const pairing = bestBalancedPairing(group.efPlayers);
    matches.push(buildMatchRecord(
      { teamA: pairing.teamA, teamB: pairing.teamB, court: courtNumber },
        0, roundNumber, eventId, drawVersion, userEmail, "Elimination Final" // ADDED
    ));
  });

  return matches;
}