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
  // --- Get the current event data & team numbers --- //
  const currentEventData = getActiveEventTeamsAndDrawVersion(payload);
  const currentDrawVersion = currentEventData.currentDrawVersion;
  const teamNumbers = currentEventData.teams;
  console.log('The teams are', teamNumbers);
  if (roundsValue === 1) {
      generatePlayoffOneRoundGroup(payload, roundNumber, eventId, drawVersion, userEmail);

  }

  // return matches;
}

// *** Get the distinct Team values for the active event's current player version *** //
// *** Get the active event's unique Teams and CurrentDrawVersion *** //
function getActiveEventTeamsAndDrawVersion(payload) {
  const activeEvent = payload.events.find(
    e => String(e.EventID) === String(payload.activeEventId)
  );
  if (!activeEvent) return { teams: [], currentDrawVersion: null };

  const teams = payload.players
    .filter(p =>
      String(p.EventID) === String(activeEvent.EventID) &&
      String(p.PlayerVersion) === String(activeEvent.CurrentPlayerVersion)
    )
    .map(p => p.Team)
    .filter(t => t !== null && t !== undefined && t !== '');

  return {
    teams: [...new Set(teams)].sort((a, b) => Number(a) - Number(b)),
    currentDrawVersion: activeEvent.CurrentDrawVersion
  };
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