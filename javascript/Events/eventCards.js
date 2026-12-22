/**
 * ============================================================
 * EVENT CARDS
 * Covers: the My Events screen (card rendering, day-of-week
 * icons), tap-vs-drag handling to view detail or set the
 * active event, the Event Detail edit form (courts/DUPR limit
 * steppers), and the data-loading pipeline that fetches events
 * from Firestore on app startup and re-fetches player/draw
 * data whenever the active event changes.
 *
 * Depends on functions defined elsewhere:
 * - navigateToScreen() — core router, in JavaScript.js
 * - renderPlayerCards(), renderGenerateDrawDetails() — playerCards.js
 * - renderDrawCards(), renderCurrentRoundView(), renderStandingsView() — drawCards.js
 * - window.fetchEventsFromFirestore(), window.setActiveEventInFirestore(),
 *   window.updateEventInFirestore(), window.listenToDrawChanges() — fireStone.js
 *
 * window.cachedUserUniverse (the global in-memory cache) is
 * declared here since it's first populated by this file's
 * preFetchUserUniverseData(), but it's read/written from
 * every other screen file too.
 * ============================================================
 */

// GLOBAL BROWSER CACHE
window.cachedUserUniverse = {
  events: [],
  activeEventId: null,
  dupr: [],
  players: [],
  draw: [],
  userAccess: []
};

// ---------- MY EVENTS SCREEN RENDERING ----------

/**
 * Builds the event elements out of client-side cache
 */
function renderUserEventCards(payload, containerId) {
  console.log("renderUserEventCards received payload:", payload);

  const container = document.getElementById(containerId);
  if (!container) {
    console.error(`DOM Element '#${containerId}' not found!`);
    return;
  }

  let events = [];
  let activeId = null;

  if (payload && payload.events) {
    events = payload.events;
    activeId = payload.activeEventId;
  } else if (Array.isArray(payload)) {
    events = payload;
    activeId = window.cachedUserUniverse ? window.cachedUserUniverse.activeEventId : null;
  }

  if (events.length === 0) {
    container.innerHTML = `
      <div class="no-data-placeholder">
        <h3>No Authorized Events Found</h3>
      </div>
    `;
    return;
  }

  events.sort((a, b) => {
    const dateA = a.EventDate || a.eventDate || '';
    const dateB = b.EventDate || b.eventDate || '';
    if (!dateA) return 1;
    if (!dateB) return -1;
    return new Date(dateA) - new Date(dateB);
  });

  let currentEventHtml = '';
  let otherEventsHtml = '';
  let otherCount = 0;

  events.forEach(event => {
    const currentId = event.EventID || event.eventId;
    const isActive = (String(currentId) === String(activeId));

    const rawDate = event.EventDate || event.eventDate || '';
    let displayDate = 'Ongoing';
    if (rawDate) {
      displayDate = rawDate.split('T')[0];
    }

    const iconAsset = getDayIconUrl(rawDate);
    const iconMarkup = `<img src="${iconAsset}" alt="Day Icon" class="card-icon-images">`;

    const cardClass = isActive ? 'app-card active-event' : 'app-card';
    const activeBadge = isActive ? `<span class="active-pill-badge">ACTIVE</span>` : '';

    const cardMarkup = `
      <div class="${cardClass}" id="event-card-${currentId}" data-event-id="${currentId}">
        <div class="card-icon-wrapper">
          ${iconMarkup}
        </div>
        <div class="card-content">
          <h3>${event.EventName || 'Unnamed Event'} ${activeBadge}</h3>
          <p>📍 ${event.EventLocation || 'Main Facility'}</p>
          <p class="card-meta-line">
            ${displayDate} &nbsp;||&nbsp; ${event.NumberofCourts || 1} Courts
          </p>
        </div>
        <span class="card-arrow">→</span>
      </div>
    `;

    if (isActive) {
      currentEventHtml += cardMarkup;
    } else {
      otherEventsHtml += cardMarkup;
      otherCount++;
    }
  });

  let finalHtml = '';

  if (currentEventHtml) {
    finalHtml += `
      <div class="event-section-title current">Current Event</div>
      ${currentEventHtml}
    `;
  }

  if (otherCount > 0) {
    finalHtml += `
      <div class="event-section-title other">Other Events</div>
      ${otherEventsHtml}
    `;
  }

  container.innerHTML = finalHtml;
  enableLongHoldToActivate(containerId);
  console.log("Successfully rendered event grid sorted chronologically (ascending).");
}

function getDayIconUrl(dateString) {
  const fallbackEmoji = "🎾";

  if (!dateString) return fallbackEmoji;

  try {
    const pureDateStr = dateString.split('T')[0];
    const parts = pureDateStr.split('-');
    const dateObj = new Date(parts[0], parts[1] - 1, parts[2]);

    const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const targetDayName = dayNames[dateObj.getDay()];

    const iconUrl = daysOfWeek[0][targetDayName];
    return iconUrl || fallbackEmoji;
  } catch (err) {
    console.error("Error evaluating day icon:", err);
    return fallbackEmoji;
  }
}

// ---------- TAP-VS-LONG-HOLD: VIEW DETAIL OR SET ACTIVE EVENT ----------

/**
 * Single source of truth for tap-vs-long-hold handling on event cards.
 *
 * Tap       → opens the event detail view
 * Long hold → sets the event as the active event
 *
 * A small amount of finger movement is allowed during the hold so
 * normal mobile touch movement does not accidentally cancel it.
 */
function enableLongHoldToActivate(containerId) {
  const container = document.getElementById(containerId);
  if (!container) return;

  container.querySelectorAll('.app-card[data-event-id]').forEach(card => {

    let holdTimer = null;
    let isLongHold = false;
    let startX = 0;
    let startY = 0;

    const HOLD_DURATION = 650; // milliseconds
    const MAX_MOVEMENT = 15;   // pixels allowed while holding


    // ------------------------------------------------------------
    // TOUCH START
    // ------------------------------------------------------------

    card.addEventListener('touchstart', (e) => {

      if (!e.touches || !e.touches.length) return;

      startX = e.touches[0].clientX;
      startY = e.touches[0].clientY;

      isLongHold = false;

      clearTimeout(holdTimer);

      holdTimer = setTimeout(async () => {

        isLongHold = true;

        const eventId = card.dataset.eventId;

        // --------------------------------------------------------
        // Already active — nothing to do
        // --------------------------------------------------------

        if (
          String(eventId) ===
          String(window.cachedUserUniverse.activeEventId)
        ) {
          return;
        }

        // --------------------------------------------------------
        // Visual feedback
        // --------------------------------------------------------

        card.classList.add('long-hold-active');

        // Prevent the subsequent touchend from being interpreted
        // as a normal tap.
        window.suppressNextCardClick = true;

        try {

          // ------------------------------------------------------
          // Set active event in Firestore
          // ------------------------------------------------------

          await window.setActiveEventInFirestore(
            eventId,
            window.currentUserEmail
          );

          // ------------------------------------------------------
          // Update local active event
          // ------------------------------------------------------

          window.cachedUserUniverse.activeEventId = eventId;

          // ------------------------------------------------------
          // Clear stale event-specific data
          // ------------------------------------------------------

          window.cachedUserUniverse.players = [];
          window.cachedUserUniverse.draw = [];
          window.cachedUserUniverse.userAccess = [];

          // ------------------------------------------------------
          // Re-render event cards
          // ------------------------------------------------------

          renderUserEventCards(window.cachedUserUniverse, containerId);

          // ------------------------------------------------------
          // Refresh all event-scoped views
          // ------------------------------------------------------

          await refreshAllEventScopedViews();

          // ------------------------------------------------------
          // On-screen confirmation
          // ------------------------------------------------------

          const activatedEvent = window.cachedUserUniverse.events.find(
            ev => String(ev.EventID || ev.eventId) === String(eventId)
          );

          if (activatedEvent) {

            const eventName = activatedEvent.EventName || 'Unnamed Event';
            const eventLocation = activatedEvent.EventLocation || 'Main Facility';
            const rawDate = activatedEvent.EventDate || activatedEvent.eventDate || '';
            const eventDate = rawDate ? rawDate.split('T')[0] : 'Ongoing';

            // showActiveEventChangedToast(
            //   `Active event changed to ${eventName}, ${eventLocation}, ${eventDate}`
            // );
            alert(`Active event changed to ${eventName}, ${eventLocation}, ${eventDate}`);
          }

        } catch (err) {

          console.error(
            "Failed to set active event:",
            err
          );

        } finally {

          card.classList.remove('long-hold-active');

        }

      }, HOLD_DURATION);

    }, { passive: false });


    // ------------------------------------------------------------
    // TOUCH MOVE
    // ------------------------------------------------------------

    card.addEventListener('touchmove', (e) => {

      if (!e.touches || !e.touches.length) return;

      const currentX = e.touches[0].clientX;
      const currentY = e.touches[0].clientY;

      const deltaX = Math.abs(currentX - startX);
      const deltaY = Math.abs(currentY - startY);

      // Allow small natural finger movement.
      // Cancel the hold only if the finger moves too far.
      if (
        deltaX > MAX_MOVEMENT ||
        deltaY > MAX_MOVEMENT
      ) {
        clearTimeout(holdTimer);
        holdTimer = null;
      }

    }, { passive: true });


    // ------------------------------------------------------------
    // TOUCH END
    // ------------------------------------------------------------

    card.addEventListener('touchend', () => {

      clearTimeout(holdTimer);
      holdTimer = null;

      if (!isLongHold) {

        // --------------------------------------------------------
        // Normal tap → open detail view
        // --------------------------------------------------------

        const eventId = card.dataset.eventId;

        updateActiveEvent(eventId);
      }

      isLongHold = false;

    });


    // ------------------------------------------------------------
    // TOUCH CANCEL
    // ------------------------------------------------------------

    card.addEventListener('touchcancel', () => {

      clearTimeout(holdTimer);
      holdTimer = null;

      isLongHold = false;

    });


    // ------------------------------------------------------------
    // CONTEXT MENU (Android long-press menu)
    // ------------------------------------------------------------

    card.addEventListener('contextmenu', (e) => {
      e.preventDefault();
    });

  });
}

// ** Active Event Update Message
function showActiveEventChangedToast(message) {
  const toast = document.createElement('div');
  toast.className = 'active-event-toast';
  toast.textContent = message;

  document.body.appendChild(toast);

  setTimeout(() => {
    toast.classList.add('fade-out');
    setTimeout(() => toast.remove(), 300);
  }, 2500);
}

/**
 * Re-fetches and re-renders whatever event-scoped screens are currently
 * visible, and restarts the real-time draw listener — called right after
 * the active event changes, since Players/Draw/Standings/the listener are
 * all scoped to a specific EventID and would otherwise show stale data.
 */
async function refreshAllEventScopedViews() {
  const payload = window.cachedUserUniverse;

  // Players screen
  if (document.getElementById('screen-players')?.style.display === 'block') {
    await renderPlayerCards(payload);
  }

  // Draw screen (any of its three tabs)
  if (document.getElementById('screen-draw')?.style.display === 'block') {
    await renderDrawCards(payload);
    await renderCurrentRoundView(payload);
    await renderStandingsView(payload);
  }

  // Generate Draw screen
  if (document.getElementById('screen-generate-draw')?.style.display === 'block') {
    renderGenerateDrawDetails(payload);
  }

  // Also restart the real-time listener, since it's scoped to a specific EventID/DrawVersion
  startDrawListener();
}

// ---------- EVENT DETAIL EDIT FORM ----------

/**
 * ACTION ROUTINE: Instantly targets a tournament, filters its data locally, and syncs the sheet in background
 */
function updateActiveEvent(eventId) {
  console.log("Loading event detail state for ID:", eventId);

  if (!window.cachedUserUniverse || !window.cachedUserUniverse.events) {
    console.error("Global cache universe is missing!");
    return;
  }

  const targetEvent = window.cachedUserUniverse.events.find(e => String(e.EventID || e.eventId) === String(eventId));

  if (!targetEvent) {
    alert("Error: Tournament record could not be found.");
    return;
  }

  let inputDate = '';
  if (targetEvent.EventDate) {
    inputDate = targetEvent.EventDate.split('T')[0];
  }

  const detailContainer = document.getElementById('event-detail-content');
  if (!detailContainer) return;

  const duprVal = targetEvent["DUPR Limit"] !== undefined ? targetEvent["DUPR Limit"] : (targetEvent.duprLimit || 0);
  const matchTimeVal = targetEvent.MatchTime || 10;

  detailContainer.innerHTML = `
    <input type="hidden" id="edit-event-id" value="${targetEvent.EventID || ''}">

    <div class="detail-form-group">
      <label for="edit-event-name">Event Name</label>
      <input type="text" id="edit-event-name" class="detail-input" value="${targetEvent.EventName || ''}">
    </div>

    <div class="detail-form-group">
      <label for="edit-event-date">Date</label>
      <input type="date" id="edit-event-date" class="detail-input" value="${inputDate}">
    </div>

    <div class="detail-form-group">
      <label for="edit-event-location">Location</label>
      <input type="text" id="edit-event-location" class="detail-input" value="${targetEvent.EventLocation || ''}">
    </div>

    <div class="detail-form-group">
      <label>Number of Courts</label>
      <div class="score-control">
        <button class="score-btn" onclick="adjustCourts(-1)">−</button>
        <span id="courts-value" class="score-value">${targetEvent.NumberofCourts || 1}</span>
        <button class="score-btn" onclick="adjustCourts(1)">+</button>
      </div>
      <input type="hidden" id="edit-event-courts" value="${targetEvent.NumberofCourts || 1}">
    </div>
    
    <div class="detail-form-group">
      <label>Match Time</label>
      <div class="score-control">
        <button class="score-btn" onclick="adjustMatchTime(-1)">−</button>
        <span id="match-time-value" class="score-value">${matchTimeVal}</span>
        <button class="score-btn" onclick="adjustMatchTime(1)">+</button>
      </div>
      <input type="hidden" id="edit-event-timer" value="${matchTimeVal}">
    </div>

    <div class="detail-form-group">
      <label>DUPR Limit</label>
      <div class="score-control">
        <button class="score-btn" onclick="adjustDuprLimit(-1)">−</button>
        <span id="dupr-value" class="score-value">${duprVal}</span>
        <button class="score-btn" onclick="adjustDuprLimit(1)">+</button>
      </div>
      <input type="hidden" id="edit-event-dupr" value="${duprVal}">
    </div>

    <div class="form-action-bar">
      <button class="btn-secondary" onclick="navigateToScreen('events')">Cancel</button>
      <button class="btn-primary" onclick="updateActiveEventDetails()">Update</button>
    </div>
  `;

  navigateToScreen('event-detail');
}

function adjustCourts(direction) {
  const hiddenInput = document.getElementById('edit-event-courts');
  const displaySpan = document.getElementById('courts-value');

  let current = parseInt(hiddenInput.value) || 1;
  current += direction;
  current = Math.max(1, current); // minimum 1

  hiddenInput.value = current;
  displaySpan.innerText = current;
}

function adjustMatchTime(direction) {
  const hiddenInput = document.getElementById('edit-event-timer');
  const displaySpan = document.getElementById('match-time-value');

  let current = parseInt(hiddenInput.value) || 10;
  current = Math.min(180, Math.max(1, current + direction)); // 1 to 180 minutes

  hiddenInput.value = current;
  displaySpan.innerText = current;
}

function adjustDuprLimit(direction) {
  const hiddenInput = document.getElementById('edit-event-dupr');
  const displaySpan = document.getElementById('dupr-value');

  let current = parseFloat(hiddenInput.value) || 0;

  if (direction > 0) {
    // Increasing
    if (current === 0) {
      current = 2; // first press from 0 jumps straight to 2
    } else {
      current = Math.round((current + 0.25) * 100) / 100; // avoid floating point drift
    }
  } else {
    // Decreasing
    if (current > 2) {
      current = Math.round((current - 0.25) * 100) / 100;
    } else if (current === 2) {
      current = 0; // stepping down from 2 goes straight back to 0
    }
    // if current is already 0, do nothing (stays at 0 — the floor)
  }

  current = Math.max(0, current); // safety floor
  hiddenInput.value = current;
  displaySpan.innerText = current;
}

async function updateActiveEventDetails() {
  const eventId = document.getElementById('edit-event-id').value;
  if (!eventId) {
    console.error("Missing event context ID context framework.");
    return;
  }

  const updatedData = {
    EventID: eventId,
    EventName: document.getElementById('edit-event-name').value,
    EventDate: document.getElementById('edit-event-date').value,
    EventLocation: document.getElementById('edit-event-location').value,
    NumberofCourts: parseInt(document.getElementById('edit-event-courts').value, 10) || 1,
    MatchTime: parseInt(document.getElementById('edit-event-timer').value, 10) || 10,
    "DUPR Limit": parseFloat(document.getElementById('edit-event-dupr').value) || 0
  };

  console.log("Saving form data adjustments:", updatedData);

  if (window.cachedUserUniverse) {
    const eventIndex = window.cachedUserUniverse.events.findIndex(e => String(e.EventID || e.eventId) === String(eventId));
    if (eventIndex !== -1) {
      window.cachedUserUniverse.events[eventIndex] = {
        ...window.cachedUserUniverse.events[eventIndex],
        ...updatedData
      };
    }
    const containerId = 'active-events-list';
    renderUserEventCards(window.cachedUserUniverse, containerId);
  }

  try {
    await window.updateEventInFirestore(eventId, updatedData);
    console.log("Event updated successfully in Firestore.");
  } catch (err) {
    console.error("Failed to update event in Firestore:", err);
  }

  navigateToScreen('events');
}

// ---------- ACTIVE-EVENT DATA LOADING (app startup + event switching) ----------

function preFetchUserUniverseData() {
  const userEmail = window.currentUserEmail;
  const containerId = 'active-events-list';

  return window.fetchEventsFromFirestore(userEmail)
    .then(payload => {
      console.log("Firestore events fetch successful!", payload);
      window.cachedUserUniverse.events = payload.events;
      window.cachedUserUniverse.activeEventId = payload.activeEventId;
      renderUserEventCards(window.cachedUserUniverse, containerId);
      return payload;
    })
    .catch(err => {
      console.error("Firestore fetch failed: " + (err.message || err));
      throw err;
    });
}

/**
 * Starts the real-time Firestore listeners for the current active event:
 *   1. the event's draw (match scores)
 *   2. the event document itself — but ONLY for the settings in SYNCED_EVENT_FIELDS
 * Called on app startup and every time the active event changes, tearing down
 * any previous listeners first so only one of each is ever running.
 */

// MatchIDs with a local edit that hasn't been written yet (or is in flight)
window.pendingMatchSaves = new Set();

// Event fields that stay in sync between users. CurrentRound is deliberately NOT here —
// each device keeps its own round; only the main PickleMe app writes it to Firestore.
const SYNCED_EVENT_FIELDS = [
  'GameID', 'Scoring', 'LadderScoring', 'DrawWeighting', 'PairingMethod',
  'TimerStatus', 'TimerDurationMs', 'TimerEndsAt', 'TimerRemainingMs'   // shared event timer
];

function startDrawListener() {
  if (window.currentDrawUnsubscribe) {
    window.currentDrawUnsubscribe();
    window.currentDrawUnsubscribe = null;
  }
  if (window.currentEventUnsubscribe) {
    window.currentEventUnsubscribe();
    window.currentEventUnsubscribe = null;
  }
  if (window.currentPlayerUnsubscribe) {
    window.currentPlayerUnsubscribe();
    window.currentPlayerUnsubscribe = null;
  }

  const activeEventId = window.cachedUserUniverse.activeEventId;
  const activeEvent = window.cachedUserUniverse.events.find(
    e => String(e.EventID || e.eventId) === String(activeEventId)
  );
  if (!activeEvent) return;

  window.currentDrawUnsubscribe = window.listenToDrawChanges(
    activeEventId,
    activeEvent.CurrentDrawVersion,
    applyLiveDrawUpdate
  );
  window.currentEventUnsubscribe = window.listenToEventChanges(activeEventId, applyLiveEventUpdate);
  window.currentPlayerUnsubscribe = window.listenToPlayerChanges(
    activeEventId,
    activeEvent.CurrentPlayerVersion,
    applyLivePlayerUpdate
  );

  // Show (or hide) the shared timer for whichever event is now active
  if (typeof refreshEventTimer === 'function') refreshEventTimer();
}

// ---------- LIVE PLAYER SYNC ----------

// PlayerID -> number of local edits scheduled or in flight. While > 0, the live
// listener keeps our local copy of that player instead of overwriting it.
window.pendingPlayerWrites = new Map();

function beginPlayerWrite(playerId) {
  window.pendingPlayerWrites.set(playerId, (window.pendingPlayerWrites.get(playerId) || 0) + 1);
}

function endPlayerWrite(playerId) {
  const n = (window.pendingPlayerWrites.get(playerId) || 0) - 1;
  if (n <= 0) window.pendingPlayerWrites.delete(playerId);
  else window.pendingPlayerWrites.set(playerId, n);
}

function applyLivePlayerUpdate(incoming) {
  console.log("Live player update received:", incoming.length, "players");
  const cache = window.cachedUserUniverse;
  const localById = new Map((cache.players || []).map(p => [p.PlayerID, p]));

  cache.players = incoming.map(remote =>
    (window.pendingPlayerWrites.get(remote.PlayerID) || 0) > 0 && localById.has(remote.PlayerID)
      ? localById.get(remote.PlayerID)
      : remote
  );

  const isOpen = (id) => document.getElementById(id)?.style.display === 'block';

  // Player detail: leave if the player was deleted elsewhere; don't redraw the edit form while someone is typing in it
  if (isOpen('screen-player-detail') && window.currentPlayerDetailId) {
    const stillExists = cache.players.some(p => p.PlayerID === window.currentPlayerDetailId);
    if (!stillExists) {
      exitPlayerDetail();
    } else {
      const content = document.getElementById('player-detail-content');
      const typing = window.currentPlayerDetailIndex === 0 && content && content.contains(document.activeElement);
      if (!typing) renderPlayerDetailView();
    }
  }

  // Players screen: Check In tab or roster tab
  if (isOpen('screen-players')) {
    if (document.getElementById('view-checkin')?.classList.contains('active')) {
      if (!document.querySelector('.app-card.dragging')) renderCheckInView(cache);  // never mid-drag
    } else {
      renderPlayerCards(cache, { silent: true });
    }
  }

  // Names and ladder depend on players too
  if (isOpen('screen-match-detail')) renderMatchScoreView();
  if (isOpen('screen-draw')) {
    renderDrawCards(cache, { silent: true });
    if (document.getElementById('view-current-round')?.classList.contains('active')) {
      renderCurrentRoundView(cache, { silent: true });
    }
    if (document.getElementById('view-standings')?.classList.contains('active')) {
      renderStandingsView(cache);
    }
  }
}

function applyLiveEventUpdate(remoteEvent) {
  const cache = window.cachedUserUniverse;
  const activeEvent = cache.events.find(
    e => String(e.EventID || e.eventId) === String(cache.activeEventId)
  );
  if (!activeEvent) return;

  // Copy only the synced fields; skip the update entirely if nothing changed
  // (this also swallows the echo of our own writes).
  const changedFields = [];
  SYNCED_EVENT_FIELDS.forEach(field => {
    if (remoteEvent[field] !== undefined && activeEvent[field] !== remoteEvent[field]) {
      activeEvent[field] = remoteEvent[field];
      changedFields.push(field);
    }
  });
  if (changedFields.length === 0) return;

  // Shared timer: update the bottom bar on every screen (apps without timer.js just skip this)
  if (changedFields.some(f => f.startsWith('Timer'))) {
    console.log("Live timer update received:", changedFields.filter(f => f.startsWith('Timer')));
    if (typeof refreshEventTimer === 'function') refreshEventTimer();
  }
  // A timer-only change has nothing else to redraw
  if (changedFields.every(f => f.startsWith('Timer'))) return;

  console.log("Live event settings update received.");

  // Games screen: move the green "active game" highlight
  if (document.getElementById('screen-games')?.style.display === 'block') {
    renderActiveGameHighlight();
  }

  // Score-entry screen reads Scoring (Points vs Wins vs None), so redraw it if open
  if (document.getElementById('screen-match-detail')?.style.display === 'block') {
    renderMatchScoreView();
  }

  if (document.getElementById('screen-draw')?.style.display === 'block') {
    if (document.getElementById('view-current-round')?.classList.contains('active')) {
      renderCurrentRoundView(cache, { silent: true });   // also redraws the Scoring toggle
    }
    if (document.getElementById('view-standings')?.classList.contains('active')) {
      renderStandingsView(cache);                        // also redraws the Ladder toggle
    }
    renderDrawCards(cache, { silent: true });
  }
}

function applyLiveDrawUpdate(incoming) {
  const cache = window.cachedUserUniverse;
  const localById = new Map((cache.draw || []).map(m => [m.MatchID, m]));

  // Keep our local copy of any match we're mid-edit on; take server data for the rest
  cache.draw = incoming.map(remote =>
    window.pendingMatchSaves.has(remote.MatchID) && localById.has(remote.MatchID)
      ? localById.get(remote.MatchID)
      : remote
  );

  // If the score-entry screen is open, re-point it at the fresh objects
  const matchScreenOpen = document.getElementById('screen-match-detail')?.style.display === 'block';
  if (matchScreenOpen && window.currentRoundMatches?.length) {
    const currentId = window.currentRoundMatches[window.currentMatchIndex]?.MatchID;
    const byId = new Map(cache.draw.map(m => [m.MatchID, m]));

    window.currentRoundMatches = window.currentRoundMatches
      .map(m => byId.get(m.MatchID))
      .filter(Boolean);
    const newIndex = window.currentRoundMatches.findIndex(m => m.MatchID === currentId);

    if (newIndex === -1) {            // this match was deleted/replaced by someone else
      exitToCurrentRoundScreen();
      return;
    }
    window.currentMatchIndex = newIndex;
    renderMatchScoreView();
  }

  // Draw screen: only re-render what's visible, without loading flashes
  if (document.getElementById('screen-draw')?.style.display === 'block') {
    renderDrawCards(cache, { silent: true });
    if (document.getElementById('view-current-round')?.classList.contains('active')) {
      renderCurrentRoundView(cache, { silent: true });
    }
    if (document.getElementById('view-standings')?.classList.contains('active')) {
      renderStandingsView(cache);
    }
  }
}