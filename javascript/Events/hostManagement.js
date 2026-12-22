function renderHostManagementScreen(payload) {
  const activeEventId = payload.activeEventId;
  const activeEvent = payload.events.find(e => String(e.EventID) === String(activeEventId));

  const eventName = activeEvent?.EventName;
  
  document.getElementById('ah-event-name').innerText = eventName || 'No Event Name';
}