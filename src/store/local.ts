import type { LiveRoom, LiveState } from "../types";
import type { Store } from "./index";

const KEY = "openseat:live:v2";

/** Browser-only store: syncs across tabs on one device. Used when Firestore isn't configured. */
export class LocalStore implements Store {
  readonly kind = "local" as const;
  private channel = "BroadcastChannel" in window ? new BroadcastChannel("openseat") : null;
  private listeners: ((s: LiveState) => void)[] = [];

  constructor() {
    this.channel?.addEventListener("message", () => this.emit());
    window.addEventListener("storage", (e) => e.key === KEY && this.emit());
  }

  subscribe(cb: (s: LiveState) => void) {
    this.listeners.push(cb);
    cb(this.read());
  }

  async checkIn(roomId: string, until: number) {
    this.mutate(roomId, (r) => r.checkins.push(until));
  }

  async checkOut(roomId: string, until: number) {
    this.mutate(roomId, (r) => {
      const i = r.checkins.indexOf(until);
      r.checkins.splice(i >= 0 ? i : 0, 1);
    });
  }

  async setFull(roomId: string, until: number) {
    this.mutate(roomId, (r) => { r.fullUntil = until; });
  }

  private read(): LiveState {
    try { return JSON.parse(localStorage.getItem(KEY) ?? "{}") as LiveState; } catch { return {}; }
  }

  private mutate(roomId: string, fn: (r: LiveRoom) => void) {
    const s = this.read();
    const now = Date.now();
    const r: LiveRoom = s[roomId] ?? { checkins: [], fullUntil: 0 };
    r.checkins = r.checkins.filter((x) => x > now);
    fn(r);
    s[roomId] = r;
    try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* private mode */ }
    this.channel?.postMessage("update");
    this.emit();
  }

  private emit() {
    const s = this.read();
    this.listeners.forEach((cb) => cb(s));
  }
}
