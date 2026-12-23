import { api, TOKEN_KEY } from "./client";
import { upload } from "./coursework.api";
import type { User } from "../types";

// The office settings page reads its profile from this key, so the server profile is copied here.
const KEY = "office-profile";

interface Profile {
  name: string;
  email: string;
  phone: string;
  nic: string;
  address: string;
  photo: string;
}

function remember(p: Profile) {
  try {
    localStorage.setItem(KEY, JSON.stringify(p));
  } catch {
    // ignore
  }
}

// Loads the profile of the logged-in office or admin account.
export async function loadProfileData(user: User | null) {
  if (!user || !sessionStorage.getItem(TOKEN_KEY)) return;
  if (user.role !== "OFFICE" && user.role !== "ADMIN") return;
  remember(await api<Profile>("/me/profile"));
}

export async function saveProfileToServer(p: Profile) {
  if (!sessionStorage.getItem(TOKEN_KEY)) return;
  try {
    let photo = p.photo;
    if (photo.startsWith("data:")) {
      const blob = await (await fetch(photo)).blob();
      photo = (await upload(new File([blob], "profile-photo", { type: blob.type }))).url;
    }
    const saved = { ...p, photo };
    await api("/me/profile", { method: "PUT", body: JSON.stringify(saved) });
    remember(saved);
  } catch (error) {
    window.alert(`Not saved: ${error instanceof Error ? error.message : "Could not save the profile."}`);
  }
}
