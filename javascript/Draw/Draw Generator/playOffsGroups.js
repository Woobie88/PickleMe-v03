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
  const activeEvent = payload.events.find(
    e => String(e.EventID) === String(payload.activeEventId)
  );
  if (!activeEvent) return;

  // --- Get the current event data & team numbers --- //
  const teams = getActiveEventTeams(payload);
  console.log('The teams are', teams);

  // --- Get results by team --- //
  const matches = window.cachedUserUniverse.draw || [];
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
      // 'Wins'
      return (b.metrics.wins - a.metrics.wins) ||
             (b.metrics.margin - a.metrics.margin);
    });

  console.table(ranked.map((t, i) => ({ rank: i + 1, teamNumber: t.teamNumber, ...t.metrics })));

  const courtsCount = Math.min(activeEvent.NumberofCourts, Math.floor(teams.length / 2));
  console.log('The courts are', courtsCount);

  if (Number(roundsValue) === 1) {
    return generatePlayoffOneRoundGroup(payload, roundNumber, eventId, drawVersion, userEmail);
  }
}

// *** Get the distinct Team values for the active event's current player version *** //
// *** Get the active event's unique Teams and CurrentDrawVersion *** //
function getActiveEventTeams(payload) {

  const teams = payload.players
    .map(p => p.Team)
    .filter(t => t !== null && t !== undefined && t !== '');

  return [...new Set(teams)].sort((a, b) => Number(a) - Number(b));
}

// ---------- 1 ROUND: FINAL ONLY ----------

function generatePlayoffOneRoundGroup(payload, roundNumber, eventId, drawVersion, userEmail) {
  console.log('The payload is',payload);
  // const matches = await getDrawMatches(activeEventId, currentDrawVersion);
  // const rankedPlayers = getStandingsRankedPlayers(payload);
  // const courtsCount = Math.ceil(rankedPlayers.length / 4);

  // const matches = [];
  // for (let c = 0; c < courtsCount; c++) {
  //   const courtPlayers = rankedPlayers.slice(c * 4, c * 4 + 4);
  //   if (courtPlayers.length < 4) {
  //     console.log(`Eliminated (insufficient players for a full court): ${courtPlayers.map(p => p.PlayerID).join(', ')}`);
  //     break;
  //   }

  //   const courtNumber = c + 1;
  //   const pairing = bestBalancedPairing(courtPlayers);
  //   matches.push(buildMatchRecord(
  //       { teamA: pairing.teamA, teamB: pairing.teamB, court: courtNumber },
  //       0, roundNumber, eventId, drawVersion, userEmail, "Final" // ADDED
  //       ));
  // }

  // return matches;
}