import { useSyncExternalStore } from "react";

/** Workspace preferences. They are kept in this browser only. */
export type Settings = {
  company: string;
  suggestSkills: boolean;
  showScores: boolean;
  notifyTopMatch: boolean;
  /** Notifications older than this have been seen. */
  seenUntil: string;
};

const KEY = "hirestages-settings";
const DEFAULTS: Settings = {
  company: "HireStages Inc.",
  suggestSkills: true,
  showScores: true,
  notifyTopMatch: false,
  seenUntil: "",
};

const listeners = new Set<() => void>();
let current = load();

function load(): Settings {
  try {
    const saved = JSON.parse(window.localStorage.getItem(KEY) ?? "{}") as Partial<Settings> | null;
    return { ...DEFAULTS, ...saved };
  } catch {
    return DEFAULTS;
  }
}

export function saveSettings(changes: Partial<Settings>) {
  current = { ...current, ...changes };
  try {
    window.localStorage.setItem(KEY, JSON.stringify(current));
  } catch {
    // Storage is blocked. The change still lasts for this visit.
  }
  listeners.forEach((listener) => listener());
}

export const resetSettings = () => saveSettings(DEFAULTS);

export function useSettings(): Settings {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => current,
  );
}

/** "HireStages Inc." becomes "HireStages Careers" on the public pages. */
export const careersName = (company: string) =>
  `${company.trim().replace(/,?\s+(Inc|Ltd|LLC)\.?$/i, "") || "HireStages"} Careers`;
