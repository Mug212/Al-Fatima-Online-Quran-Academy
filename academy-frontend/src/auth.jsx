import { createContext, useContext, useEffect, useState } from "react";
import { api, getToken, setToken, clearToken } from "./api.js";

const Ctx = createContext(null);
export const useAuth = () => useContext(Ctx);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    if (!getToken()) { setReady(true); return; }
    api("/auth/me").then((d) => setUser(d.user)).catch(() => clearToken()).finally(() => setReady(true));
  }, []);
  const login = async (email, password, userId, remember) => {
    const d = await api("/auth/login", { method: "POST", body: { email, password, ...(userId ? { userId } : {}) } });
    setToken(d.token, remember);
    setUser(d.user);
    return d.user;
  };
  const logout = () => { clearToken(); setUser(null); };
  return <Ctx.Provider value={{ user, ready, login, logout }}>{children}</Ctx.Provider>;
}
