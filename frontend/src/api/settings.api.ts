import { api, TOKEN_KEY } from "./client";
import { settingsStore, type Settings } from "../data/settingsStore";
import type { User } from "../types";

// Loads the Nenasala settings for whoever is logged in. Without a server token, the defaults are used.
export async function loadSettingsData(user: User | null) {
  settingsStore.reset();
  if (!user || !sessionStorage.getItem(TOKEN_KEY)) return;
  settingsStore.replace(await api<Settings>("/settings"));
}

export async function saveSettings(changes: Partial<Settings>) {
  if (!sessionStorage.getItem(TOKEN_KEY)) {
    settingsStore.update(changes);
    return;
  }
  settingsStore.replace(await api<Settings>("/settings", { method: "PUT", body: JSON.stringify(changes) }));
}
