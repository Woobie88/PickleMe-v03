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

const userAccess = await window.fetchUsersFromFirestore(eventId);
const payload = { ...otherData, userAccess };