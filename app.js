import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getAuth, onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { getDatabase, ref, onValue, get } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-database.js";

export const firebaseConfig = {
  apiKey: "AIzaSyAHRoh-U86uZ_KmnhB6guDx6fjiRaFI4Bo",
  authDomain: "new-project-c1917.firebaseapp.com",
  databaseURL: "https://new-project-c1917-default-rtdb.firebaseio.com",
  projectId: "new-project-c1917",
  storageBucket: "new-project-c1917.firebasestorage.app",
  messagingSenderId: "260265771734",
  appId: "1:260265771734:android:fa37bc620109bd3436bf77"
};

export const MAX_ITEMS = 10;
export const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getDatabase(app);

export const el = (id) => document.getElementById(id);
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, m => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
export const countOf = (obj) => obj ? Object.keys(obj).length : 0;
export const itemTs = (m) => Number(m?.timestamp ?? m?.time ?? m?.uploaded_at ?? 0) || 0;

// Seen tracking: ek baar open karne par count 0, naya data aane par sirf naye items ka count
const seenKey = (k) => `ptf_seen_${window.uid || 'anon'}_${k}`;
export const getSeenTs = (k) => Number(localStorage.getItem(seenKey(k)) || 0);
export const markSeen = (k, items) => {
  const arr = Array.isArray(items) ? items : Object.values(items || {});
  const maxTs = arr.reduce((mx, m) => Math.max(mx, itemTs(m)), 0);
  const now = Math.max(getSeenTs(k), maxTs || Date.now());
  localStorage.setItem(seenKey(k), String(now));
};
export const unseenCount = (items, k) => {
  const since = getSeenTs(k);
  const arr = Array.isArray(items) ? items : Object.values(items || {});
  if (!arr.length) return 0;
  return arr.filter(m => itemTs(m) > since).length;
};
export const unseenNotifs = (notifs, filter = () => true) => {
  if (!notifs) return 0;
  return Object.entries(notifs).reduce((sum, [pkg, items]) => {
    if (!filter(pkg)) return sum;
    return sum + unseenCount(items, `app_${pkg}`);
  }, 0);
};

export const appLabel = (pkg, items) => {
  const first = items && Object.values(items)[0];
  return (first && first.app) ? first.app : pkg.replace(/_/g, '.');
};
export const colors = ['#e74c3c','#f1c40f','#26b8c4','#5d93c4','#8e44ad','#2ecc71','#f07157','#42b8a6','#34495e','#c0392b','#3c98d4','#16a085'];

export const fmtTime = (ms) => {
  if (!ms) return '--';
  const d = new Date(Number(ms));
  if (isNaN(d)) return ms;
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}/${p(d.getMonth()+1)}/${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
};

export function renderMsgList(items, border = '#3a96c7', emptyText = 'Koi data nahi mila.', limit = MAX_ITEMS) {
  const arr = Object.values(items || {})
    .sort((a, b) => itemTs(b) - itemTs(a))
    .slice(0, limit);
  if (!arr.length) return `<div class="empty">${emptyText}</div>`;
  return arr.map(m => `
    <div class="msg-item" style="border-left-color:${border}">
      <div class="mtitle">${esc(m.title || m.name || m.number || m.app || 'Notification')}</div>
      ${m.text || m.body || m.message ? `<div class="mtext">${esc(m.text || m.body || m.message)}</div>` : ''}
      <div class="mtime"><span>${esc(m.app || m.number || '')}</span><span>${fmtTime(itemTs(m))}</span></div>
    </div>`).join('');
}

export function mountHeader() {
  const header = `
  <div class="top">
    <a class="brand" href="dashboard.html">
      <span class="dot">P</span>
      <div>Personal<b>Tracker</b><small>free</small></div>
    </a>
    <a href="dashboard.html" style="color:#fff;text-decoration:none;font-size:22px">☰</a>
  </div>
  <div class="sub">
    <span id="devDrop">📱 Device</span>
    <button title="Profile" onclick="alert('UID: ' + (window.uid || '-'))">👤</button>
    <button title="Settings" onclick="location.href='dashboard.html'">⚙️</button>
    <button title="Logout" id="logoutBtn">↪</button>
  </div>`;
  document.body.insertAdjacentHTML('afterbegin', header);
  document.body.insertAdjacentHTML('beforeend', `<footer>Home &nbsp; Features &nbsp; Installation Guide &nbsp; FAQ / Help<br>Copyright © 2026 Personal Tracker Free</footer>`);
  el('logoutBtn').onclick = async () => { await signOut(auth); location.href = 'index.html'; };
}

export function initPage(onData) {
  mountHeader();
  onAuthStateChanged(auth, (user) => {
    if (!user) return location.href = 'index.html';
    window.uid = user.uid;
    onValue(ref(db, `device/${user.uid}`), (snap) => {
      const dev = snap.val();
      if (dev && el('devDrop')) el('devDrop').textContent = '📱 ' + (dev.device_name || 'Device');
      onData(dev, user);
    }, (err) => {
      if (el('detailBody')) el('detailBody').innerHTML = `<div class="empty">Error: ${esc(err.message)}</div>`;
      if (el('lastSeen')) el('lastSeen').textContent = 'Error: ' + err.message;
    });
  });
}

export async function refreshDevice(onData) {
  if (!window.uid) return;
  const snap = await get(ref(db, `device/${window.uid}`));
  onData(snap.val());
}
