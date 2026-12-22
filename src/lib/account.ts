"use client";

import { create } from "zustand";

export type AccountUser = {
  id: string;
  email: string | null;
  name: string | null;
  avatarUrl: string | null;
  /** False for accounts that have only ever signed in with email links or Google. */
  hasPassword: boolean;
};

export type SyncStatus = "synced" | "saving" | "offline" | "retrying";

export type OnboardingChoice = "fresh" | "device";

type AccountState = {
  /** demo: everything stays on this device. account: signed in, synced to Supabase. */
  mode: "resolving" | "demo" | "account";
  user: AccountUser | null;
  /** loading: waiting for the first copy from the server; onboarding: a new account choosing how to begin. */
  phase: "loading" | "onboarding" | "ready";
  loadError: string | null;
  displayName: string | null;
  sync: {
    status: SyncStatus;
    pending: number;
    lastSyncedAt: number | null;
    /** The project is missing a newer table (trackers): those changes wait on this device. */
    needsMigration?: boolean;
  };
  /** Set by the sync provider once an account is active. */
  actions: {
    syncNow: () => void;
    retryLoad: () => void;
    /** `trackers`: library template ids picked on a fresh start. */
    finishOnboarding: (choice: OnboardingChoice, trackers?: string[]) => void;
    /** Resolves to the number of changes still unsent when `force` is false and some remain. */
    signOut: (force?: boolean) => Promise<{ unsynced: number } | void>;
  };
};

const noop = () => {};

export const useAccount = create<AccountState>(() => ({
  mode: "resolving",
  user: null,
  phase: "ready",
  loadError: null,
  displayName: null,
  sync: { status: "synced", pending: 0, lastSyncedAt: null },
  actions: { syncNow: noop, retryLoad: noop, finishOnboarding: noop, signOut: async () => {} },
}));

/** Where a signed-in person's copy of their data is cached on this device. */
export const accountCacheKey = (userId: string) => `roomtone:u:${userId}`;
/** Set once this device holds a full copy from the server, not just a blank placeholder. */
export const accountReadyKey = (userId: string) => `roomtone:u:${userId}:ready`;
export const DEMO_KEY = "roomtone";
