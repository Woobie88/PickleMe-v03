function renderAddEventDetailScreen() {
  document.getElementById('ae-event-name').value = '';
  document.getElementById('ae-event-location').value = '';

  const today = new Date();
  const yyyy = today.getFullYear();
  const mm = String(today.getMonth() + 1).padStart(2, '0');
  const dd = String(today.getDate()).padStart(2, '0');
  document.getElementById('ae-event-date').value = `${yyyy}-${mm}-${dd}`;

  document.getElementById('ae-courts-value').innerText = 1;
  document.getElementById('ae-event-courts').value = 1;

  document.getElementById('ae-timer-value').innerText = 10;
  document.getElementById('ae-event-timer').value = 10;

  document.getElementById('ae-dupr-value').innerText = 0;
  document.getElementById('ae-event-dupr').value = 0;
}

function adjustAeCourts(direction) {
  const hiddenInput = document.getElementById('ae-event-courts');
  const displaySpan = document.getElementById('ae-courts-value');

  let current = parseInt(hiddenInput.value, 10) || 1;
  current = Math.min(20, Math.max(1, current + direction));

  hiddenInput.value = current;
  displaySpan.innerText = current;

  const buttons = displaySpan.parentElement.querySelectorAll('.score-btn');
  buttons[0].disabled = current <= 1;
  buttons[1].disabled = current >= 20;
}

function adjustAeDuprLimit(direction) {
  const hiddenInput = document.getElementById('ae-event-dupr');
  const displaySpan = document.getElementById('ae-dupr-value');
  let current = parseFloat(hiddenInput.value) || 0;

  if (direction > 0) {
    current = current === 0 ? 2 : Math.round((current + 0.25) * 100) / 100;
  } else {
    if (current > 2) current = Math.round((current - 0.25) * 100) / 100;
    else if (current === 2) current = 0;
  }

  current = Math.max(0, current);
  hiddenInput.value = current;
  displaySpan.innerText = current;
}

function adjustAeTimer(direction) {
  const hiddenInput = document.getElementById('ae-event-timer');
  const displaySpan = document.getElementById('ae-timer-value');
  let current = parseInt(hiddenInput.value) || 10;
  current = Math.min(180, Math.max(1, current + direction));   // 1 to 180 minutes
  hiddenInput.value = current;
  displaySpan.innerText = current;
}

async function createNewEvent() {
  const eventName = document.getElementById('ae-event-name').value.trim();
  const eventLocation = document.getElementById('ae-event-location').value.trim();
  const eventDate = document.getElementById('ae-event-date').value;
  const numOfCourts = Number(document.getElementById('ae-event-courts').value) || 1;
  const matchTime = Number(document.getElementById('ae-event-timer').value) || 10;
  const duprLimit = Number(document.getElementById('ae-event-dupr').value) || 0;

  if (!eventName || !eventDate) {
    alert("Please enter an event name and date.");
    return;
  }

  const eventID = generatePlayerId();

  try {
    await window.addEventInFirestore({
      AllPlayersPresent: "Yes",
      Balancing: "DUPR",
      CurrentDrawVersion: 0,
      CurrentPlayerVersion: 0,
      CurrentRound: 1,
      CycleRounds: 10,
      "DUPR Limit": duprLimit,
      DUPRMatchUpDelta: 0,
      DUPRTeamDelta: 0,
      DrawWeighting: 0,
      EventDate: eventDate,
      EventID: eventID,
      EventLocation: eventLocation,
      EventName: eventName,
      GameID: "keep-it-fair",
      LadderScoring: "Overs",
      Lives: 1,
      MatchTime: matchTime,
      NumberOfTeams: 2,
      NumberofCourts: numOfCourts,
      NumberofRound: 10,
      PairingMethod: "",
      PlayOff: null,
      PlayoffEFRound: null,
      PlayoffFinalRound: null,
      PlayoffRounds: null,
      PlayoffStartRound: null,
      PlayoffType: null,
      RedivisionPromoteCount: 2,
      RedivisionStartRound: 1,
      Scoring: "Points",
      TeamsDraft: "3rd Round Reversal",
      TimeLimit: 2,
      TimerDurationMs: matchTime * 60000,
      TimerEndsAt: null,
      TimerRemainingMs: null,
      TimerStatus: "off",
      UpdateEmail: window.currentUserEmail
    });

    await window.addUserAccessInFirestore({
      AcessID: generatePlayerId(),
      EventID: eventID,
      Role: "Host",
      UserEmail: window.currentUserEmail,
      UserName: window.currentUserName,
      UpdateEmail: window.currentUserEmail
    });

    await preFetchUserUniverseData(); // reload so the new event shows
    navigateToScreen('events');
  } catch (err) {
    console.error("Failed to create event:", err);
    alert("Couldn't create the event.");
  }
}