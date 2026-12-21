import { createContext, useEffect, useState, type ReactNode } from "react";
import type { User } from "../types";
import { loginRequest } from "../api/auth.api";
import { TOKEN_KEY } from "../api/client";
import { loadStudentData } from "../api/student.api";

interface AuthContextValue {
  user: User | null;
  login: (username: string, password: string) => Promise<User>;
  logout: () => void;
}

export const AuthContext = createContext<AuthContextValue | null>(null);

const STORAGE_KEY = "lms_user";

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(() => {
    const saved = sessionStorage.getItem(STORAGE_KEY);
    return saved ? (JSON.parse(saved) as User) : null;
  });

  const [ready, setReady] = useState(!user);

  // After a page refresh, load the data before showing any page.
  useEffect(() => {
    loadStudentData(user)
      .catch((error: Error) => {
        // An expired login goes back to the login page.
        if ("status" in error && error.status === 401) logout();
        else window.alert(error.message);
      })
      .finally(() => setReady(true));
    // Runs once, for the login saved before the refresh.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function login(username: string, password: string) {
    const loggedIn = await loginRequest(username, password);
    await loadStudentData(loggedIn);
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(loggedIn));
    setUser(loggedIn);
    return loggedIn;
  }

  function logout() {
    sessionStorage.removeItem(STORAGE_KEY);
    sessionStorage.removeItem(TOKEN_KEY);
    setUser(null);
    loadStudentData(null);
  }

  return (
    <AuthContext.Provider value={{ user, login, logout }}>
      {ready ? children : <p className="p-10 text-center text-sm text-slate-500">Loading...</p>}
    </AuthContext.Provider>
  );
}
