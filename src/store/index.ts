import type { LiveState } from "../types";
import { LocalStore } from "./local";

/** Live check-in database. Local by default; Firestore when configured. */
export interface Store {
  readonly kind: "local" | "firestore";
  subscribe(cb: (state: LiveState) => void): void;
  checkIn(roomId: string, until: number): Promise<void>;
  checkOut(roomId: string, until: number): Promise<void>;
  setFull(roomId: string, until: number): Promise<void>;
}

export async function createStore(): Promise<Store> {
  const env = import.meta.env;
  if (env.VITE_FIREBASE_PROJECT_ID && env.VITE_FIREBASE_API_KEY) {
    try {
      const { FirestoreStore } = await import("./firestore");
      return await FirestoreStore.connect({
        apiKey: env.VITE_FIREBASE_API_KEY,
        authDomain: env.VITE_FIREBASE_AUTH_DOMAIN,
        projectId: env.VITE_FIREBASE_PROJECT_ID,
        appId: env.VITE_FIREBASE_APP_ID,
      });
    } catch (err) {
      console.warn("Firestore unavailable, falling back to local store", err);
    }
  }
  return new LocalStore();
}
