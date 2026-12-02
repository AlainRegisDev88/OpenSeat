import { BUILDINGS, TYPES, ROOMS } from "./data.js";

const STORE_KEY = "openseat:v1";
const CHECKIN_MIN = 90;   // a check-in holds a seat for 90 min
const FULL_MIN = 30;      // a "full" report lasts 30 min
const CLOSE = "22:00";    // campus spaces close (library late hours)

const $ = (s) => document.querySelector(s);
const bById = Object.fromEntries(BUILDINGS.map((b) => [b.id, b]));

const state = {
  building: "all",
  type: "all",
  freeOnly: false,
  q: "",
  override: null, // { day, minutes } when previewing another time
  mine: loadMine(),
};

/* ---------- time helpers ---------- */
const toMin = (hhmm) => { const [h, m] = hhmm.split(":").map(Number); return h * 60 + m; };
const fmt = (min) => `${String(Math.floor(min / 60)).padStart(2, "0")}:${String(min % 60).padStart(2, "0")}`;
function now() {
  if (state.override) return state.override;
  const d = new Date();
  return { day: d.getDay(), minutes: d.getHours() * 60 + d.getMinutes(), live: true };
}

/* ---------- shared live store (localStorage + cross-tab sync) ----------
   Shape: { [roomId]: { checkins: [expiryTs...], fullUntil: ts } }
   Swap these two functions for Firestore to sync across devices. */
function readStore() {
  try { return JSON.parse(localStorage.getItem(STORE_KEY)) || {}; } catch { return {}; }
}
function writeStore(s) {
  try { localStorage.setItem(STORE_KEY, JSON.stringify(s)); } catch {}
  channel?.postMessage("update");
}
function loadMine() {
  try { return JSON.parse(localStorage.getItem(STORE_KEY + ":mine")) || null; } catch { return null; }
}
function saveMine(v) {
  state.mine = v;
  try { localStorage.setItem(STORE_KEY + ":mine", JSON.stringify(v)); } catch {}
}
const channel = "BroadcastChannel" in window ? new BroadcastChannel("openseat") : null;
if (channel) channel.onmessage = render;
window.addEventListener("storage", (e) => e.key === STORE_KEY && render());

function live(roomId) {
  const t = Date.now();
  const r = readStore()[roomId] || {};
  return {
    here: (r.checkins || []).filter((x) => x > t).length,
    reportedFull: (r.fullUntil || 0) > t,
  };
}
function mutate(roomId, fn) {
  const s = readStore();
  const t = Date.now();
  const r = s[roomId] || { checkins: [], fullUntil: 0 };
  r.checkins = (r.checkins || []).filter((x) => x > t);
  fn(r, t);
  s[roomId] = r;
  writeStore(s);
}

/* ---------- status engine ---------- */
function statusOf(room, t) {
  const today = (room.sched[t.day] || []).map(([s, e, label]) => ({ s: toMin(s), e: toMin(e), label }))
    .sort((a, b) => a.s - b.s);
  const current = today.find((c) => t.minutes >= c.s && t.minutes < c.e);
  const next = today.find((c) => c.s > t.minutes);
  const { here, reportedFull } = t.live ? live(room.id) : { here: 0, reportedFull: false };

  if (current) {
    return { key: "busy", label: "In use", rank: 3,
      detail: `${current.label} until ${fmt(current.e)}`, freeAt: current.e, here };
  }
  const until = next ? next.s : toMin(CLOSE);
  const freeFor = until - t.minutes;
  const untilText = next ? `Free until ${fmt(next.s)} · ${next.label} next` : `Free until close (${CLOSE})`;

  if (reportedFull || here >= room.seats) {
    return { key: "full", label: "Full", rank: 2, detail: "Reported full by students", freeFor, here };
  }
  if (freeFor <= 0) return { key: "busy", label: "Closed", rank: 4, detail: "Closed for the day", here };
  if (freeFor < 30) {
    return { key: "soon", label: "Free briefly", rank: 1, detail: untilText, freeFor, here };
  }
  return { key: "free", label: here ? "Free seats" : "Empty", rank: 0, detail: untilText, freeFor, here };
}

/* ---------- render ---------- */
function filtered(t) {
  const q = state.q.trim().toLowerCase();
  return ROOMS
    .filter((r) => state.building === "all" || r.building === state.building)
    .filter((r) => state.type === "all" || r.type === state.type)
    .filter((r) => !q || `${r.name} ${bById[r.building].name} ${r.features.join(" ")}`.toLowerCase().includes(q))
    .map((r) => ({ room: r, st: statusOf(r, t) }))
    .filter((x) => !state.freeOnly || x.st.key === "free" || x.st.key === "soon")
    .sort((a, b) => a.st.rank - b.st.rank || (b.st.freeFor || 0) - (a.st.freeFor || 0));
}

function render() {
  const t = now();
  const all = ROOMS.map((r) => statusOf(r, t));
  const freeCount = all.filter((s) => s.key === "free" || s.key === "soon").length;
  const seatsFree = ROOMS.reduce((n, r, i) =>
    (all[i].key === "free" || all[i].key === "soon") ? n + Math.max(0, r.seats - all[i].here) : n, 0);

  $("#free-count").textContent = freeCount;
  $("#total-count").textContent = ROOMS.length;
  $("#seat-count").textContent = seatsFree;
  const dayName = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][t.day];
  $("#clock").textContent = `${dayName} ${fmt(t.minutes)}`;
  $("#clock-mode").textContent = t.live ? "Live" : "Preview";
  $("#clock-mode").dataset.live = !!t.live;
  $("#when").textContent = t.live ? "right now" : `on ${dayName} at ${fmt(t.minutes)}`;

  // building tabs counts
  document.querySelectorAll("[data-building]").forEach((btn) => {
    const id = btn.dataset.building;
    const n = ROOMS.filter((r, i) => (id === "all" || r.building === id) && (all[i].key === "free" || all[i].key === "soon")).length;
    btn.querySelector(".n").textContent = n;
    btn.setAttribute("aria-pressed", state.building === id);
  });

  renderMine(t);

  const list = filtered(t);
  const el = $("#rooms");
  if (!list.length) {
    el.innerHTML = `<p class="empty">No rooms match. Try another building or turn off “Free only”.</p>`;
    return;
  }
  el.innerHTML = list.map(({ room, st }) => {
    const b = bById[room.building];
    const isMine = state.mine?.roomId === room.id;
    const pct = Math.min(100, Math.round((st.here / room.seats) * 100));
    const canAct = t.live && st.key !== "busy";
    return `
    <article class="room s-${st.key}">
      <div class="room-main">
        <div class="room-head">
          <h3>${room.name}</h3>
          <span class="pill">${st.label}</span>
        </div>
        <p class="where">${b.name} · ${TYPES[room.type]} · ${room.seats} seats</p>
        <p class="detail">${st.detail}</p>
        ${st.here ? `<div class="meter" title="${st.here} checked in"><span style="width:${pct}%"></span></div>
          <p class="here">${st.here} checked in</p>` : ""}
        <p class="tags">${room.features.map((f) => `<span>${f}</span>`).join("")}</p>
      </div>
      ${canAct ? `<div class="room-actions">
        ${isMine
          ? `<button class="btn primary" data-act="out" data-id="${room.id}">I’m leaving</button>`
          : `<button class="btn primary" data-act="in" data-id="${room.id}">I’m here</button>`}
        <button class="btn ghost" data-act="full" data-id="${room.id}">${st.key === "full" ? "Seats opened up" : "It’s full"}</button>
      </div>` : ""}
    </article>`;
  }).join("");
}

function renderMine(t) {
  const box = $("#mine");
  const m = state.mine;
  if (!m || m.until < Date.now()) { if (m) saveMine(null); box.hidden = true; return; }
  const room = ROOMS.find((r) => r.id === m.roomId);
  const mins = Math.max(0, Math.round((m.until - Date.now()) / 60000));
  box.hidden = false;
  box.innerHTML = `You’re checked in at <strong>${room.name}</strong>, ${bById[room.building].short}.
    Seat held for ${mins} more min. <button class="link" data-act="out" data-id="${room.id}">Check out</button>`;
}

/* ---------- actions ---------- */
function act(kind, id) {
  if (kind === "in") {
    if (state.mine) mutate(state.mine.roomId, (r) => r.checkins.shift()); // move seats
    const until = Date.now() + CHECKIN_MIN * 60000;
    mutate(id, (r) => r.checkins.push(until));
    saveMine({ roomId: id, until });
    toast("Checked in. Others can now see a seat is taken.");
  } else if (kind === "out") {
    mutate(id, (r) => r.checkins.shift());
    saveMine(null);
    toast("Checked out. Thanks for freeing the seat.");
  } else if (kind === "full") {
    mutate(id, (r, t) => { r.fullUntil = r.fullUntil > t ? 0 : t + FULL_MIN * 60000; });
    toast("Thanks — updated for everyone.");
  }
  render();
}
let toastTimer;
function toast(msg) {
  const el = $("#toast");
  el.textContent = msg;
  el.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove("show"), 2400);
}

/* ---------- wire up ---------- */
function setup() {
  $("#tabs").innerHTML =
    `<button data-building="all">All buildings <span class="n"></span></button>` +
    BUILDINGS.map((b) => `<button data-building="${b.id}">${b.short} <span class="n"></span></button>`).join("");
  $("#type").innerHTML = `<option value="all">All spaces</option>` +
    Object.entries(TYPES).map(([k, v]) => `<option value="${k}">${v}s</option>`).join("");

  $("#tabs").addEventListener("click", (e) => {
    const b = e.target.closest("[data-building]");
    if (b) { state.building = b.dataset.building; render(); }
  });
  $("#type").addEventListener("change", (e) => { state.type = e.target.value; render(); });
  $("#free-only").addEventListener("change", (e) => { state.freeOnly = e.target.checked; render(); });
  $("#search").addEventListener("input", (e) => { state.q = e.target.value; render(); });

  document.body.addEventListener("click", (e) => {
    const b = e.target.closest("[data-act]");
    if (b) act(b.dataset.act, b.dataset.id);
  });

  // time preview (plan ahead / demo on weekends)
  const day = $("#pv-day"), time = $("#pv-time");
  const applyPreview = () => {
    state.override = day.value === "live" ? null : { day: Number(day.value), minutes: toMin(time.value || "10:00") };
    time.disabled = day.value === "live";
    render();
  };
  day.addEventListener("change", applyPreview);
  time.addEventListener("input", applyPreview);

  render();
  setInterval(render, 30000);
}

setup();
