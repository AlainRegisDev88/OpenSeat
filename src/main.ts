import "./styles.css";
import { BUILDINGS, BUILDING_BY_ID } from "./data/buildings";
import { LIGHT_LABEL, MODE_LABEL, ROOMS, TYPE_LABEL } from "./data/rooms";
import { isUsable, statusOf } from "./lib/status";
import { DAY_NAMES, currentMoment, fmt, toMin } from "./lib/time";
import { createStore, type Store } from "./store";
import type { Day, LiveState, Moment, Room, RoomStatus } from "./types";

const CHECKIN_MIN = 90;
const FULL_MIN = 30;
const MINE_KEY = "openseat:mine:v2";

interface Mine { roomId: string; until: number }

const state = {
  building: "all",
  type: "all",
  mode: "all",
  lighting: "all",
  freeOnly: false,
  q: "",
  preview: null as Moment | null,
  live: {} as LiveState,
  mine: loadMine(),
};

let store: Store;

const $ = <T extends HTMLElement = HTMLElement>(sel: string) => document.querySelector<T>(sel)!;
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

function loadMine(): Mine | null {
  try { return JSON.parse(localStorage.getItem(MINE_KEY) ?? "null") as Mine | null; } catch { return null; }
}
function saveMine(m: Mine | null) {
  state.mine = m;
  try { localStorage.setItem(MINE_KEY, JSON.stringify(m)); } catch { /* ignore */ }
}

const moment = (): Moment => state.preview ?? currentMoment();

function computeAll(t: Moment): Map<string, RoomStatus> {
  return new Map(ROOMS.map((r) => [
    r.id, statusOf(r, BUILDING_BY_ID[r.building], t, t.live ? state.live[r.id] : undefined),
  ]));
}

function matches(r: Room): boolean {
  const q = state.q.trim().toLowerCase();
  const b = BUILDING_BY_ID[r.building];
  return (state.building === "all" || r.building === state.building)
    && (state.type === "all" || r.type === state.type)
    && (state.mode === "all" || r.mode === state.mode)
    && (state.lighting === "all" || r.lighting === state.lighting)
    && (!q || `${r.name} ${b.name} ${r.features.join(" ")} ${MODE_LABEL[r.mode]}`.toLowerCase().includes(q));
}

function hoursText(id: string, day: Day): string {
  const h = BUILDING_BY_ID[id].hours[day];
  return h ? `${h.open}–${fmt(toMin(h.close))}` : "Closed";
}

function render() {
  const t = moment();
  const all = computeAll(t);
  const usable = ROOMS.filter((r) => isUsable(all.get(r.id)!));
  const seats = usable.reduce((n, r) => n + Math.max(0, r.seats - all.get(r.id)!.here), 0);

  $("#free-count").textContent = String(usable.length);
  $("#total-count").textContent = String(ROOMS.length);
  $("#seat-count").textContent = String(seats);
  $("#when").textContent = t.live ? "right now" : `on ${DAY_NAMES[t.day]} at ${fmt(t.minutes)}`;
  $("#clock").textContent = `${DAY_NAMES[t.day]} ${fmt(t.minutes)}`;
  const mode = $("#clock-mode");
  mode.textContent = t.live ? "Live" : "Preview";
  mode.dataset.live = String(t.live);
  $("#sync").textContent = store?.kind === "firestore" ? "Synced campus-wide" : "Local demo mode";

  document.querySelectorAll<HTMLButtonElement>("[data-building]").forEach((btn) => {
    const id = btn.dataset.building!;
    const n = usable.filter((r) => id === "all" || r.building === id).length;
    btn.querySelector(".n")!.textContent = String(n);
    btn.setAttribute("aria-pressed", String(state.building === id));
  });

  const hb = $("#hours");
  if (state.building === "all") {
    hb.innerHTML = BUILDINGS.map((b) => `<span><b>${b.short}</b> ${hoursText(b.id, t.day)}</span>`).join("");
  } else {
    const b = BUILDING_BY_ID[state.building];
    hb.innerHTML = `<span><b>${esc(b.name)}</b></span>` +
      ([1, 6, 0] as Day[]).map((d) => `<span>${d === 1 ? "Mon–Fri" : DAY_NAMES[d]} ${hoursText(b.id, d)}</span>`).join("");
  }

  renderMine();

  const list = ROOMS.filter(matches)
    .map((room) => ({ room, st: all.get(room.id)! }))
    .filter((x) => !state.freeOnly || isUsable(x.st))
    .sort((a, b) => a.st.rank - b.st.rank || b.st.freeFor - a.st.freeFor);

  const el = $("#rooms");
  if (!list.length) {
    el.innerHTML = `<p class="empty">No spaces match these filters. Try another building, or turn off “Free only”.</p>`;
    return;
  }
  el.innerHTML = list.map(({ room, st }) => roomCard(room, st, t)).join("");
}

function roomCard(room: Room, st: RoomStatus, t: Moment): string {
  const b = BUILDING_BY_ID[room.building];
  const isMine = state.mine?.roomId === room.id;
  const pct = Math.min(100, Math.round((st.here / room.seats) * 100));
  const canAct = t.live && (isUsable(st) || st.key === "full");
  return `
  <article class="room s-${st.key}">
    <div class="room-main">
      <div class="room-head">
        <h3>${esc(room.name)}</h3>
        <span class="pill">${st.label}</span>
      </div>
      <p class="where">${esc(b.name)} · ${TYPE_LABEL[room.type]} · ${room.seats} seats</p>
      <p class="detail">${esc(st.detail)}</p>
      ${st.here ? `<div class="meter"><span style="width:${pct}%"></span></div>
        <p class="here">${st.here} of ${room.seats} seats checked in</p>` : ""}
      <p class="tags">
        <span class="attr">${MODE_LABEL[room.mode]}</span>
        <span class="attr light-${room.lighting}">${LIGHT_LABEL[room.lighting]}</span>
        ${room.features.map((f) => `<span>${esc(f)}</span>`).join("")}
      </p>
    </div>
    ${canAct ? `<div class="room-actions">
      ${isMine
        ? `<button class="btn primary" data-act="out" data-id="${room.id}">I’m leaving</button>`
        : st.key === "full" ? "" : `<button class="btn primary" data-act="in" data-id="${room.id}">I’m here</button>`}
      <button class="btn ghost" data-act="full" data-id="${room.id}">${st.key === "full" ? "Seats opened up" : "It’s full"}</button>
    </div>` : ""}
  </article>`;
}

function renderMine() {
  const box = $("#mine");
  const m = state.mine;
  if (!m || m.until < Date.now()) { if (m) saveMine(null); box.hidden = true; return; }
  const room = ROOMS.find((r) => r.id === m.roomId);
  if (!room) { saveMine(null); box.hidden = true; return; }
  const mins = Math.max(0, Math.round((m.until - Date.now()) / 60000));
  box.hidden = false;
  box.innerHTML = `You’re checked in at <strong>${esc(room.name)}</strong>, ${BUILDING_BY_ID[room.building].short}.
    Seat held for ${mins} more min. <button class="link" data-act="out" data-id="${room.id}">Check out</button>`;
}

async function act(kind: string, id: string) {
  try {
    if (kind === "in") {
      if (state.mine) await store.checkOut(state.mine.roomId, state.mine.until);
      const until = Date.now() + CHECKIN_MIN * 60000;
      await store.checkIn(id, until);
      saveMine({ roomId: id, until });
      toast("Checked in. Everyone can now see this seat is taken.");
    } else if (kind === "out" && state.mine) {
      await store.checkOut(state.mine.roomId, state.mine.until);
      saveMine(null);
      toast("Checked out. Thanks for freeing the seat.");
    } else if (kind === "full") {
      const live = state.live[id];
      const isFull = (live?.fullUntil ?? 0) > Date.now();
      await store.setFull(id, isFull ? 0 : Date.now() + FULL_MIN * 60000);
      toast(isFull ? "Marked as having seats again." : "Thanks. Marked full for the next 30 min.");
    }
  } catch (err) {
    console.error(err);
    toast("Couldn’t update. Check your connection.");
  }
  render();
}

let toastTimer: number | undefined;
function toast(msg: string) {
  const el = $("#toast");
  el.textContent = msg;
  el.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => el.classList.remove("show"), 2600);
}

function options(entries: Record<string, string>, all: string): string {
  return `<option value="all">${all}</option>` +
    Object.entries(entries).map(([k, v]) => `<option value="${k}">${v}</option>`).join("");
}

async function init() {
  $("#tabs").innerHTML =
    `<button data-building="all">All buildings <span class="n"></span></button>` +
    BUILDINGS.map((b) => `<button data-building="${b.id}">${b.short} <span class="n"></span></button>`).join("");
  $("#type").innerHTML = options(TYPE_LABEL, "All spaces");
  $("#mode").innerHTML = options(MODE_LABEL, "Group or individual");
  $("#lighting").innerHTML = options(LIGHT_LABEL, "Any lighting");

  $("#tabs").addEventListener("click", (e) => {
    const b = (e.target as HTMLElement).closest<HTMLElement>("[data-building]");
    if (b) { state.building = b.dataset.building!; render(); }
  });
  const bindSelect = (sel: string, key: "type" | "mode" | "lighting") =>
    $<HTMLSelectElement>(sel).addEventListener("change", (e) => {
      state[key] = (e.target as HTMLSelectElement).value; render();
    });
  bindSelect("#type", "type");
  bindSelect("#mode", "mode");
  bindSelect("#lighting", "lighting");
  $<HTMLInputElement>("#free-only").addEventListener("change", (e) => {
    state.freeOnly = (e.target as HTMLInputElement).checked; render();
  });
  $<HTMLInputElement>("#search").addEventListener("input", (e) => {
    state.q = (e.target as HTMLInputElement).value; render();
  });

  document.body.addEventListener("click", (e) => {
    const b = (e.target as HTMLElement).closest<HTMLElement>("[data-act]");
    if (b) void act(b.dataset.act!, b.dataset.id!);
  });

  const day = $<HTMLSelectElement>("#pv-day");
  const time = $<HTMLInputElement>("#pv-time");
  const applyPreview = () => {
    state.preview = day.value === "live"
      ? null
      : { day: Number(day.value) as Day, minutes: toMin(time.value || "10:00"), live: false };
    time.disabled = day.value === "live";
    render();
  };
  day.addEventListener("change", applyPreview);
  time.addEventListener("input", applyPreview);

  render();
  store = await createStore();
  store.subscribe((live) => { state.live = live; render(); });
  window.setInterval(render, 30000);
}

void init();
