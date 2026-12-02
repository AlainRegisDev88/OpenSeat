import { initializeApp } from "firebase/app";
import {
  arrayRemove, arrayUnion, collection, doc, getFirestore, onSnapshot, setDoc,
} from "firebase/firestore";
import type { LiveRoom, LiveState } from "../types";
import type { Store } from "./index";

/**
 * Firestore store: every device on campus sees the same check-ins in real time.
 * Collection `rooms/{roomId}` = { checkins: number[], fullUntil: number }.
 */
export class FirestoreStore implements Store {
  readonly kind = "firestore" as const;
  private db;

  constructor(config: Record<string, string | undefined>) {
    this.db = getFirestore(initializeApp(config));
  }

  subscribe(cb: (s: LiveState) => void) {
    onSnapshot(collection(this.db, "rooms"), (snap) => {
      const state: LiveState = {};
      snap.forEach((d) => {
        const data = d.data() as Partial<LiveRoom>;
        state[d.id] = { checkins: data.checkins ?? [], fullUntil: data.fullUntil ?? 0 };
      });
      cb(state);
    });
  }

  async checkIn(roomId: string, until: number) {
    await setDoc(doc(this.db, "rooms", roomId), { checkins: arrayUnion(until) }, { merge: true });
  }

  async checkOut(roomId: string, until: number) {
    await setDoc(doc(this.db, "rooms", roomId), { checkins: arrayRemove(until) }, { merge: true });
  }

  async setFull(roomId: string, until: number) {
    await setDoc(doc(this.db, "rooms", roomId), { fullUntil: until }, { merge: true });
  }
}
