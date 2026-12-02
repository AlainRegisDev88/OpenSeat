import "./styles.css";
import { BUILDINGS, BUILDING_BY_ID } from "./data/buildings";
import { EXCLUSIVE_NOTE, LIGHT_LABEL, MODE_LABEL, ROOMS, TYPE_LABEL } from "./data/rooms";
import { hoursLabel, isUsable, statusOf } from "./lib/status";
import { DAY_NAMES, currentMoment, fmt, toMin } from "./lib/time";
import { createStore, type Store } from "./store";
import type { Day, LiveState, Moment, Room, RoomStatus, StudyMode } from "./types";

const CHECKIN_MIN = 90;
const FULL_MIN = 30;
const MINE_KEY = "openseat:mine:v2";

interface Mine { roomId: string; until: number }

const state = {
  mode: "all",
  building: "all",
  type: "all",
  q: "",
  preview: null as Moment | null,
  live: {} as LiveState,
  mine: loadMine(),
};

let store: Store | undefined;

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

const MODE_NAV: [string, string][] = [
  ["all", "All spaces"], ["quiet", "Quiet / individual"], ["group", "Group study"], ["general", "General study"],
];

/** Short code shown on a room's cover, e.g. "217", "207A", "GL". */
function roomCode(r: Room): string {
  const m = r.name.match(/\b(\d{3}[AB]?)\b/);
  if (m) return m[1];
  return r.name.replace(/\(.*?\)/g, "").split(/\s+/).filter((w) => /^[A-Z]/.test(w)).slice(0, 2).map((w) => w[0]).join("");
}

function matches(r: Room, skip?: "mode" | "building" | "type"): boolean {
  const q = state.q.trim().toLowerCase();
  const b = BUILDING_BY_ID[r.building];
  return (skip === "mode" || state.mode === "all" || r.mode === state.mode)
    && (skip === "building" || state.building === "all" || r.building === state.building)
    && (skip === "type" || state.type === "all" || r.type === state.type)
    && (!q || `${r.name} ${b.name} ${r.features.join(" ")} ${MODE_LABEL[r.mode]} ${TYPE_LABEL[r.type]}`.toLowerCase().includes(q));
}

function navButton(group: string, id: string, label: string, count: number, active: boolean): string {
  return `<button data-${group}="${id}" aria-pressed="${active}">
    <span>${esc(label)}</span><span class="n">${count}</span></button>`;
}

function render() {
  const t = moment();
  const st = new Map<string, RoomStatus>(ROOMS.map((r) => [r.id, statusOf(r, t, t.live ? state.live[r.id] : undefined)]));
  const usable = (r: Room) => isUsable(st.get(r.id)!);

  // side nav (counts = free spaces, respecting the other filters)
  $("#modes").innerHTML = MODE_NAV.map(([id, label]) =>
    navButton("mode", id, label, ROOMS.filter((r) => usable(r) && matches(r, "mode") && (id === "all" || r.mode === id)).length, state.mode === id)).join("");
  $("#buildings").innerHTML = [["all", "All buildings"], ...BUILDINGS.map((b) => [b.id, b.short])].map(([id, label]) =>
    navButton("building", id, label, ROOMS.filter((r) => usable(r) && matches(r, "building") && (id === "all" || r.building === id)).length, state.building === id)).join("");
  const types = [...new Set(ROOMS.map((r) => r.type))];
  $("#types").innerHTML = [["all", "Any space"], ...types.map((k) => [k, TYPE_LABEL[k]])].map(([id, label]) =>
    navButton("type", id, label, ROOMS.filter((r) => usable(r) && matches(r, "type") && (id === "all" || r.type === id)).length, state.type === id)).join("");

  // header + summary
  const shown = ROOMS.filter((r) => matches(r));
  const free = shown.filter(usable).sort((a, b) => {
    const x = st.get(a.id)!, y = st.get(b.id)!;
    return x.rank - y.rank || y.freeFor - x.freeFor;
  });
  const other = shown.filter((r) => !usable(r)).sort((a, b) => st.get(a.id)!.rank - st.get(b.id)!.rank);

  $("#clock").textContent = `${DAY_NAMES[t.day]} ${fmt(t.minutes)}`;
  const mode = $("#clock-mode");
  mode.textContent = t.live ? "Live" : "Preview";
  mode.dataset.live = String(t.live);
  $("#free-count").textContent = String(free.length);
  $("#free-word").textContent = state.mode === "quiet" ? "quiet spaces" : state.mode === "group" ? "group spaces" : free.length === 1 ? "space" : "spaces";
  $("#when").textContent = t.live ? "right now" : `on ${DAY_NAMES[t.day]} at ${fmt(t.minutes)}`;
  const count = (m: StudyMode) => free.filter((r) => r.mode === m).length;
  const seats = free.reduce((n, r) => n + Math.max(0, r.seats - st.get(r.id)!.here), 0);
  $("#breakdown").innerHTML = `<b>${count("quiet")}</b> quiet · <b>${count("group")}</b> group · <b>${count("general")}</b> general · about <b>${seats}</b> open seats`;
  $("#sync").textContent = store?.kind === "firestore" ? "Live across campus" : "Demo mode (this device)";

  renderMine();

  $("#free-grid").innerHTML = free.map((r) => card(r, st.get(r.id)!, t)).join("");
  $("#none").hidden = free.length > 0;
  $("#unavail").hidden = other.length === 0;
  $("#unavail-count").textContent = `(${other.length})`;
  $("#unavail-grid").innerHTML = other.map((r) => card(r, st.get(r.id)!, t)).join("");
}

function card(room: Room, st: RoomStatus, t: Moment): string {
  const b = BUILDING_BY_ID[room.building];
  const isMine = state.mine?.roomId === room.id;
  const pct = Math.min(100, Math.round((st.here / room.seats) * 100));
  const canAct = t.live && (isUsable(st) || st.key === "full");
  const cover = room.photo
    ? `<img src="${room.photo}" alt="" loading="lazy" />`
    : `<span class="os-code">${esc(roomCode(room))}</span>`;
  const style = room.mode !== "general"
    ? `<span class="os-style style-${room.mode}">${room.mode === "quiet" ? "Quiet" : "Group"}</span>` : "";
  return `
  <article class="os-card s-${st.key}${isMine ? " is-mine" : ""}">
    <div class="os-cover b-${room.building}">${cover}</div>
    <div class="os-body">
      <div class="os-head">
        <h3>${esc(room.name)}</h3>
        <span class="os-pill">${esc(st.label)}</span>
      </div>
      <p class="os-meta">${style}${esc(b.short)} · ~${room.seats} seats${room.lighting !== "bright" ? ` · ${LIGHT_LABEL[room.lighting]}` : ""}</p>
      <p class="os-until">${esc(st.detail)}</p>
      <p class="os-hrs">${DAY_NAMES[t.day]} ${esc(hoursLabel(room, t.day))}${st.examDay ? ` · <span class="os-examnote">exam day</span>` : ""}</p>
      ${st.here ? `<div class="os-meter" aria-label="${st.here} of ${room.seats} seats taken"><span style="width:${pct}%"></span></div>` : ""}
  ${canAct ? `<div class="os-actions">
      ${isMine
        ? `<button class="os-btn ghost" data-act="out" data-id="${room.id}">Leave</button>`
        : st.key === "full" ? "" : `<button class="os-btn primary" data-act="in" data-id="${room.id}">Join</button>`}
      <button class="os-btn text" data-act="full" data-id="${room.id}">${st.key === "full" ? "Seats opened" : "It’s full"}</button>
    </div>` : ""}
    </div>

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
  box.innerHTML = `You’re in <strong>${esc(room.name)}</strong>. Seat held for ${mins} more min.
    <button class="os-link" data-act="out" data-id="${room.id}">Leave</button>`;
}

async function act(kind: string, id: string) {
  if (!store) return;
  try {
    if (kind === "in") {
      if (state.mine) await store.checkOut(state.mine.roomId, state.mine.until);
      const until = Date.now() + CHECKIN_MIN * 60000;
      await store.checkIn(id, until);
      saveMine({ roomId: id, until });
      toast("You’re in. Others can see this seat is taken.");
    } else if (kind === "out" && state.mine) {
      await store.checkOut(state.mine.roomId, state.mine.until);
      saveMine(null);
      toast("Seat freed. Thanks!");
    } else if (kind === "full") {
      const isFull = (state.live[id]?.fullUntil ?? 0) > Date.now();
      await store.setFull(id, isFull ? 0 : Date.now() + FULL_MIN * 60000);
      toast(isFull ? "Marked as having seats again." : "Thanks. Marked full for 30 min.");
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

async function init() {
  $("#exclusive").textContent = EXCLUSIVE_NOTE;

  document.body.addEventListener("click", (e) => {
    const el = e.target as HTMLElement;
    const nav = el.closest<HTMLElement>("[data-mode],[data-building],[data-type]");
    if (nav) {
      if (nav.dataset.mode) state.mode = nav.dataset.mode;
      if (nav.dataset.building) state.building = nav.dataset.building;
      if (nav.dataset.type) state.type = nav.dataset.type;
      render();
      return;
    }
    const b = el.closest<HTMLElement>("[data-act]");
    if (b) void act(b.dataset.act!, b.dataset.id!);
  });
  $<HTMLInputElement>("#search").addEventListener("input", (e) => {
    state.q = (e.target as HTMLInputElement).value; render();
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
