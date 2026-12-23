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

// ---------- HOST MANAGEMENT SCREEN ----------

async function renderUserAccessList({ silent = false } = {}) {
  const payload = window.cachedUserUniverse;
  const eventId = payload.activeEventId;
  if (!eventId) return;

  if (!silent) {
    try {
      const fetched = await window.fetchUsersFromFirestore(eventId);
      if (payload.activeEventId !== eventId) return; // event changed while loading
      payload.userAccess = fetched;
    } catch (err) {
      console.error("Failed to load userAccess:", err);
      return;
    }
  }

  const displayName = u => u.UserName || u.Name || u.UserEmail || 'Unnamed';
  const escapeText = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
  let others = 0;

  renderEntityCards({
    containerId: 'user-access-list',
    records: payload.userAccess || [],
    activeEventId: eventId,
    emptyMessage: 'No Hosts Found',
    sortFn: (a, b) =>
      (b.Role === 'Host') - (a.Role === 'Host') ||
      displayName(a).localeCompare(displayName(b)),
    getIcon: user => user.Role === 'Host'
      ? hosts['host-1']
      : hosts['host-' + (2 + (others++ % 4))],
    getExtraClass: () => 'host-card',
    getContentHtml: user => `
      <h3>${escapeText(displayName(user))}</h3>
      <p class="card-meta-line">${user.Role === 'Host' ? 'Host' : 'Assistant Host'}</p>
      ${user.Role === 'Host' ? '' :
        `<button class="btn-secondary" onclick="removeUserAccess('${user.docId}')">Delete</button>`}
    `
  });
  renderEntityCards({
    containerId: 'active-players-list',
    entityName: 'players',
    records: players,
    activeEventId: payload.activeEventId,
    emptyMessage: 'No Players Found',
    extraFilter: () => true,
    sortFn: (a, b) => {
      const duprDiff = (parseFloat(b.DUPR) || 0) - (parseFloat(a.DUPR) || 0);
      if (duprDiff !== 0) return duprDiff;
      return (parseFloat(a.RandomNumber) || 0) - (parseFloat(b.RandomNumber) || 0);
    },
    getIcon: (player, index) => {
      const seedNumber = index + 1;
      const seedUrl = playerSeeds['seed-' + seedNumber];
      return seedUrl || '🎾';
    },
    getCardId: (player) => player.PlayerID,
    getExtraClass: (player) => { // NEW
      const issue = getPlayerIssue(player);
      if (!issue) return '';
      return issue.type === 'unavailable' ? 'player-unavailable' : 'dupr-warning';
    },
    getContentHtml: (player) => {
      const issue = getPlayerIssue(player);
      const secondLine = issue
        ? issue.message
        : `${player.DUPRId || 'N/A'} ${player.DUPR ? ' || DUPR ' + player.DUPR : '0'}`;

      return `
        <h3>${player.Name || 'Unnamed Player'}</h3>
        <p class="card-meta-line">${secondLine}</p>
      `;
    },
    getOnClick: (player) => `viewPlayerDetail('${player.PlayerID}')`
  });
}

async function removeUserAccess(docId) {
  if (!confirm('Remove this person from the event?')) return;
  try {
    await window.deleteUserAccessInFirestore(docId);
    window.cachedUserUniverse.userAccess =
      window.cachedUserUniverse.userAccess.filter(u => u.docId !== docId);
    renderUserAccessList({ silent: true });
  } catch (err) {
    console.error("Failed to delete user access:", err);
    alert("Couldn't remove that person.");
  }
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
