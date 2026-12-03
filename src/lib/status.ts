"use client";
// Tiny external store shared by the page-test panel, the nav status pill and the command palette.
import { useSyncExternalStore } from "react";

export type Check = { name: string; ok: boolean; expected?: string; received?: string; at?: string; ms: number };
type State = { running: boolean; checks: Check[]; sabotage: Set<string>; runId: number };

let state: State = { running: false, checks: [], sabotage: new Set(), runId: 0 };
const subs = new Set<() => void>();
const emit = () => subs.forEach((f) => f());

export const statusStore = {
  get: () => state,
  set(patch: Partial<State>) { state = { ...state, ...patch }; emit(); },
  subscribe(f: () => void) { subs.add(f); return () => subs.delete(f); },
  requestRun() { window.dispatchEvent(new CustomEvent("pagetests:run")); },
  toggleSabotage(key: string) { window.dispatchEvent(new CustomEvent("pagetests:sabotage", { detail: key })); },
};

const server: State = { running: false, checks: [], sabotage: new Set(), runId: 0 };
export const useStatus = () => useSyncExternalStore(statusStore.subscribe, statusStore.get, () => server);
