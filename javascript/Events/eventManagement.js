// Menu toggle for managing hosts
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

function closeEventManagementFabMenu() {
  const menu = document.getElementById('event-management-fab-menu');
  if (menu.classList.contains('open')) toggleEventManagementFabMenu();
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
      <div style="display: flex; align-items: center; justify-content: space-between; gap: 12px;">
        <div>
          <h3>${escapeText(displayName(user))}</h3>
          <p class="card-meta-line">${user.Role === 'Host' ? 'Host' : 'Assistant Host'}</p>
        </div>
        ${user.Role === 'Host' ? '' : `
        <button type="button" class="fab-circle" aria-label="Delete"
                onclick="removeUserAccess('${user.docId}')"
                style="background-color: #ef4444; color: #fff; border: none; padding: 0; width: 40px; height: 40px; flex-shrink: 0; display: flex; align-items: center; justify-content: center; cursor: pointer;">
          <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 768 768" aria-hidden="true"><path fill="currentColor" fill-rule="evenodd" d="M 565.921875 92.082031 L 498.382812 92.082031 L 498.382812 84.855469 C 498.382812 63.867188 493.980469 44.421875 486.875 30 C 477.886719 11.753906 464.085938 0.421875 447.648438 0.421875 L 319.5625 0.421875 C 303.125 0.421875 289.316406 11.746094 280.335938 30 C 273.242188 44.421875 268.828125 63.867188 268.828125 84.855469 L 268.828125 92.082031 L 99.867188 92.082031 C 74.800781 92.082031 54.273438 115.316406 54.273438 143.707031 L 54.273438 195.316406 L 712.945312 195.316406 L 712.945312 143.707031 C 712.945312 115.316406 692.433594 92.082031 667.351562 92.082031 Z M 104.992188 231.398438 L 143.476562 715.917969 C 144.121094 745.179688 161.660156 762.726562 196.121094 768.535156 C 321.117188 768.535156 383.621094 768.535156 383.621094 768.535156 C 383.621094 768.535156 446.121094 768.535156 571.117188 768.535156 C 605.570312 762.71875 623.109375 745.179688 623.753906 715.917969 L 662.25 231.398438 Z M 365.5625 352.386719 C 365.5625 342.425781 373.636719 334.34375 383.609375 334.34375 C 393.574219 334.34375 401.660156 342.417969 401.660156 352.386719 L 401.660156 647.554688 C 401.660156 657.515625 393.585938 665.601562 383.609375 665.601562 C 373.644531 665.601562 365.5625 657.527344 365.5625 647.554688 Z M 505.507812 350.980469 C 506.285156 341.054688 514.964844 333.644531 524.890625 334.421875 C 534.816406 335.195312 542.242188 343.875 541.464844 353.796875 L 518.015625 648.957031 C 517.238281 658.878906 508.558594 666.300781 498.632812 665.515625 C 488.707031 664.738281 481.292969 656.058594 482.058594 646.136719 Z M 225.757812 353.796875 C 224.980469 343.875 232.402344 335.195312 242.328125 334.421875 C 252.257812 333.644531 260.9375 341.054688 261.710938 350.980469 L 285.160156 646.144531 C 285.9375 656.070312 278.523438 664.746094 268.597656 665.523438 C 258.671875 666.300781 249.992188 658.886719 249.214844 648.964844 Z M 462.292969 92.082031 L 304.929688 92.082031 L 304.929688 84.855469 C 304.929688 69.332031 307.882812 55.570312 312.628906 45.925781 C 315.488281 40.117188 318.039062 36.5 319.574219 36.5 L 447.65625 36.5 C 449.191406 36.5 451.734375 40.105469 454.601562 45.925781 C 459.347656 55.570312 462.300781 69.332031 462.300781 84.855469 L 462.300781 92.082031 Z M 462.292969 92.082031"/></svg>
        </button>`}
      </div>
    `
  });
  closeEventManagementFabMenu();
  updateAddHostButton();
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

const MAX_HOSTS = 5;
let allUsers = [];
let selectedHost = null;

async function openAddHostDialog() {
  selectedHost = null;
  document.getElementById('add-host-name').value = '';
  document.getElementById('add-host-matches').innerHTML = '';
  document.getElementById('add-host-message').textContent = '';
  document.getElementById('add-host-save').disabled = true;
  document.getElementById('add-host-dialog').showModal();

  try {
    allUsers = await window.fetchAllUsersFromFirestore();
    searchHostName(); // in case they typed while it was loading
  } catch (err) {
    console.error("Failed to load users:", err);
    document.getElementById('add-host-message').textContent = "Couldn't load users.";
  }
}

function searchHostName() {
  const text = document.getElementById('add-host-name').value.trim().toLowerCase();
  const list = document.getElementById('add-host-matches');
  const message = document.getElementById('add-host-message');
  selectedHost = null;
  document.getElementById('add-host-save').disabled = true;
  list.innerHTML = '';
  message.textContent = '';
  if (text.length < 2 || !allUsers.length) return;

  const matches = allUsers
    .filter(u => (u.Name || '').toLowerCase().includes(text))
    .slice(0, 5);
  if (!matches.length) message.textContent = 'No matching user.';

  matches.forEach(user => {
    const option = document.createElement('button');
    option.type = 'button';
    option.textContent = `${user.Name} (${user.Email})`;
    option.style.cssText = 'display:block; width:100%; text-align:left; padding:10px;';
    option.onclick = () => {
      selectedHost = user;
      document.getElementById('add-host-name').value = user.Name;
      list.innerHTML = '';
      message.textContent = user.Email;
      document.getElementById('add-host-save').disabled = false;
    };
    list.appendChild(option);
  });
}

async function saveNewHost() {
  if (!selectedHost) return;
  const eventId = window.cachedUserUniverse.activeEventId;
  const message = document.getElementById('add-host-message');
  const saveBtn = document.getElementById('add-host-save');
  saveBtn.disabled = true;

  try {
    // re-check against the latest data
    const current = await window.fetchUsersFromFirestore(eventId);
    if (current.length >= MAX_HOSTS) {
      message.textContent = `Maximum of ${MAX_HOSTS} hosts reached.`;
      return;
    }
    if (current.some(u => u.UserEmail === selectedHost.Email)) {
      message.textContent = 'That person is already a host.';
      return;
    }
    await window.addUserAccessInFirestore({
      AcessID: generatePlayerId(),
      EventID: eventId,
      Role: "User",
      UserEmail: selectedHost.Email,
      Name: selectedHost.Name,
      UpdateEmail: window.currentUserEmail
    });
    document.getElementById('add-host-dialog').close();
    renderUserAccessList();
  } catch (err) {
    console.error("Failed to add host:", err);
    message.textContent = "Couldn't add that person.";
    saveBtn.disabled = false;
  }
}

function updateAddHostButton() {
  const button = document.getElementById('add-hosts-fab-toggle');
  const count = (window.cachedUserUniverse.userAccess || []).length;
  button.style.display = count >= MAX_HOSTS ? 'none' : '';
}

// ****************** EVENT INSTRUCTION SCREENS ********************** //
// event-instructions.js
// Load with: <script type="module" src="event-instructions.js"></script>
// Match the Firebase version to the one your app already uses,
// and load this after your app has called initializeApp().
import { getFirestore, doc, getDoc, updateDoc }
  from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

const COLLECTION = "events";      // change to your collection name
const FIELD = "Instructions";     // change to your field name
const BULLET = "• ";

// Firestore value (string or array) -> bulleted textarea text
function toBullets(value) {
  const lines = Array.isArray(value) ? value : String(value || "").split(/\r?\n/);
  const clean = cleanLines(lines);
  return clean.length ? clean.map(l => BULLET + l).join("\n") : BULLET;
}

// Remove bullet characters and blank lines
function cleanLines(lines) {
  return lines
    .map(l => String(l).replace(/^\s*(•\s*)+/, "").trim())
    .filter(Boolean);
}

function attachBulletBehavior(box) {
  // beforeinput works with phone keyboards as well as desktop
  box.addEventListener("beforeinput", e => {
    const { selectionStart: start, selectionEnd: end, value } = box;
    const lineStart = value.lastIndexOf("\n", start - 1) + 1;
    const beforeCursor = value.slice(lineStart, start);

    if (e.inputType === "insertLineBreak" || e.inputType === "insertParagraph") {
      e.preventDefault();
      // Don't stack empty bullets
      if (start === end && beforeCursor.trim() === "•") return;
      box.setRangeText("\n" + BULLET, start, end, "end");
    }

    // Backspace on an empty bullet prefix joins it to the line above
    if (e.inputType === "deleteContentBackward" && start === end &&
        beforeCursor.trim() === "•") {
      e.preventDefault();
      if (lineStart > 0) box.setRangeText("", lineStart - 1, start, "end");
    }
  });

  // Keep at least one bullet, and bullet any pasted lines
  box.addEventListener("input", e => {
    if (box.value === "") box.value = BULLET;
    if (e.inputType === "insertFromPaste") box.value = toBullets(box.value);
  });
}

window.openEventInstructions = async function (eventId) {
  const container = document.getElementById("event-instructions-content");
  if (!container) return;

  container.innerHTML = `
    <div class="detail-form-group">
      <label for="edit-event-instructions">Event instructions</label>
      <textarea id="edit-event-instructions" class="detail-input" rows="12"
        style="width:100%; resize:vertical; line-height:1.6;" disabled></textarea>
      <p id="instructions-status" role="status">Loading…</p>
    </div>
    <div class="form-action-bar">
      <button type="button" class="btn-secondary" id="instructions-back">Back</button>
      <button type="button" class="btn-primary" id="instructions-save" disabled>Save</button>
    </div>
  `;

  const box = container.querySelector("#edit-event-instructions");
  const status = container.querySelector("#instructions-status");
  const saveBtn = container.querySelector("#instructions-save");

  container.querySelector("#instructions-back").onclick =
    () => window.updateActiveEvent(eventId);

  attachBulletBehavior(box);
  window.navigateToScreen("event-instructions");

  const ref = doc(getFirestore(), COLLECTION, String(eventId));
  let storedAsArray = false;

  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      status.textContent = "This event wasn't found in the database.";
      return; // Save stays disabled
    }
    const value = snap.data()[FIELD];
    storedAsArray = Array.isArray(value);
    box.value = toBullets(value);
    box.disabled = false;
    saveBtn.disabled = false;
    status.textContent = "";
  } catch (err) {
    console.error(err);
    status.textContent = "Couldn't load instructions. Go back and try again.";
    return;
  }

  saveBtn.onclick = async () => {
    const lines = cleanLines(box.value.split("\n"));
    saveBtn.disabled = true;
    status.textContent = "Saving…";
    try {
      // Saved without bullet characters, in the same type it was loaded as
      await updateDoc(ref, { [FIELD]: storedAsArray ? lines : lines.join("\n") });
      status.textContent = "Saved";
    } catch (err) {
      console.error(err);
      status.textContent = "Couldn't save. Your text is still here, so try again.";
    }
    saveBtn.disabled = false;
  };
};
