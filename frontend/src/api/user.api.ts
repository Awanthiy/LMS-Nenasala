import { api, TOKEN_KEY } from "./client";
import { setMockPassword } from "./auth.api";
import { setStaffSync, userStore, type StaffChange, type StaffRole, type StaffUser } from "../data/userStore";
import type { User } from "../types";

export async function fetchStaff() {
  return api<StaffUser[]>("/users");
}

// Creates the account in the database. Without a server login, the sample data is used instead.
export async function createStaff(data: { name: string; username: string; role: StaffRole }, password: string): Promise<StaffUser> {
  if (!sessionStorage.getItem(TOKEN_KEY)) {
    const sample = userStore.add(data);
    setMockPassword("staff", sample.id, password);
    return sample;
  }

  const saved = await api<StaffUser>("/users", {
    method: "POST",
    body: JSON.stringify({ name: data.name.trim(), username: data.username.trim(), role: data.role, password }),
  });
  userStore.insert(saved);
  return saved;
}

let queue: Promise<unknown> = Promise.resolve();
let pending = 0;

async function refresh() {
  const list = await fetchStaff();
  if (pending > 0) return; // a newer change will refresh again
  userStore.replace(list);
}

// Changes are sent one at a time, then the screen is reloaded from the database.
function onChange(change: StaffChange) {
  pending += 1;
  queue = queue
    .then(() =>
      change.type === "refresh"
        ? undefined
        : api(`/users/${change.id}/status`, { method: "PATCH", body: JSON.stringify({ status: change.status }) })
    )
    .catch((error: Error) => window.alert(`Not saved: ${error.message}`))
    .then(() => {
      pending -= 1;
      return pending === 0 ? refresh() : undefined;
    })
    .catch((error: Error) => window.alert(error.message));
}

// Only the admin can see staff accounts. Everyone else keeps the sample data.
export async function loadUserData(user: User | null) {
  setStaffSync(null);
  userStore.reset();
  if (!user || !sessionStorage.getItem(TOKEN_KEY) || user.role !== "ADMIN") return;

  userStore.replace([]);
  setStaffSync(onChange);
  await refresh();
}
