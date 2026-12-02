import type { LiveRoom, LiveState } from "../types";
import type { Store } from "./index";

// Firebase is loaded from Google's CDN at runtime, so `npm install` stays small and fast.
const SDK = "https://www.gstatic.com/firebasejs/10.14.1";

/* eslint-disable @typescript-eslint/no-explicit-any */
type FirestoreMod = any;

/**
 * Firestore store: every device on campus sees the same check-ins in real time.
 * Collection `rooms/{roomId}` = { checkins: number[], fullUntil: number }.
 */
export class FirestoreStore implements Store {
  readonly kind = "firestore" as const;

  private constructor(private fs: FirestoreMod, private db: unknown) {}

  static async connect(config: Record<string, string | undefined>): Promise<FirestoreStore> {
    const app = await import(/* @vite-ignore */ `${SDK}/firebase-app.js`);
    const fs: FirestoreMod = await import(/* @vite-ignore */ `${SDK}/firebase-firestore.js`);
    const db = fs.getFirestore(app.initializeApp(config));
    return new FirestoreStore(fs, db);
  }

  subscribe(cb: (s: LiveState) => void) {
    this.fs.onSnapshot(this.fs.collection(this.db, "rooms"), (snap: any) => {
      const state: LiveState = {};
      snap.forEach((d: any) => {
        const data = d.data() as Partial<LiveRoom>;
        state[d.id] = { checkins: data.checkins ?? [], fullUntil: data.fullUntil ?? 0 };
      });
      cb(state);
    });
  }

  private ref(roomId: string) {
    return this.fs.doc(this.db, "rooms", roomId);
  }

  async checkIn(roomId: string, until: number) {
    await this.fs.setDoc(this.ref(roomId), { checkins: this.fs.arrayUnion(until) }, { merge: true });
  }

  async checkOut(roomId: string, until: number) {
    await this.fs.setDoc(this.ref(roomId), { checkins: this.fs.arrayRemove(until) }, { merge: true });
  }

  async setFull(roomId: string, until: number) {
    await this.fs.setDoc(this.ref(roomId), { fullUntil: until }, { merge: true });
  }
}
