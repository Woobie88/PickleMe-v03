// Menu toggle for adding players
function toggleEventManagementFabMenu() {
  const menu = document.getElementById('event-management-fab-menu');
  const plusIcon = document.getElementById('event-management-plus-icon');
  const xIcon = document.getElementById('event-management-x-icon');
  const label = document.getElementById('event-management-main-label');

  const isOpen = menu.classList.toggle('open');

  plusIcon.style.display = isOpen ? 'none' : 'block';
  xIcon.style.display = isOpen ? 'block' : 'none';
  label.style.display = isOpen ? 'none' : 'block';
}

function renderHostManagementScreen(payload) {
  const activeEventId = payload.activeEventId;
  const activeEvent = payload.events.find(e => String(e.EventID) === String(activeEventId));

  const eventName = activeEvent?.EventName;
  
  document.getElementById('ah-event-name').innerText = eventName || 'No Event Name';
}

async function loadUserAccess() {
  const eventId = window.cachedUserUniverse.activeEventId;
  if (!eventId) return;

  try {
    const users = await window.fetchUsersFromFirestore(eventId);
    // ignore the result if the active event changed while loading
    if (window.cachedUserUniverse.activeEventId !== eventId) return;
    window.cachedUserUniverse.userAccess = users;
    console.log("userAccess loaded:", users.length);
  } catch (err) {
    console.error("Failed to load userAccess:", err);
  }
}
