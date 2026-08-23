/// <reference types="chrome"/>
import type { Settings } from "../types";

export const getSettings = (): Promise<Settings> => {
  return chrome.storage.local
    .get(null)
    .then((items) => items.settings as Settings);
};
export const setSettings = (settings: Settings): Promise<void> => {
  return chrome.storage.local.set({ settings });
};
