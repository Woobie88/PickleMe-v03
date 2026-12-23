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

function renderUserAccessList() {
  const container = document.getElementById('user-access-list');
  if (!container) return;

  const users = window.cachedUserUniverse.userAccess || [];
  container.innerHTML = users.length ? '' : '<p>No users yet.</p>';

  users.forEach(user => {
    const card = document.createElement('div');
    card.className = 'app-card';
    card.style.justifyContent = 'space-between';

    const name = document.createElement('span');
    name.textContent = user.UserName || user.Name || user.UserEmail;

    const btn = document.createElement('button');
    btn.className = 'btn-secondary';
    btn.textContent = 'Delete';
    btn.onclick = async () => {
      if (!confirm(`Remove ${name.textContent} from this event?`)) return;
      btn.disabled = true;
      try {
        await window.deleteUserAccessInFirestore(user.docId);
        window.cachedUserUniverse.userAccess =
          window.cachedUserUniverse.userAccess.filter(u => u.docId !== user.docId);
        renderUserAccessList();
      } catch (err) {
        console.error("Failed to delete user access:", err);
        alert("Couldn't remove that user.");
        btn.disabled = false;
      }
    };

    card.append(name, btn);
    container.appendChild(card);
  });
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
