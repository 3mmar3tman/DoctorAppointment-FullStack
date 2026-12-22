import { createContext, useCallback, useEffect, useMemo, useState } from "react";
import { jwtDecode } from "jwt-decode";

export const AuthContext = createContext(null);

function decodeSession(token) {
  try {
    const decoded = jwtDecode(token);
    if (!decoded?.id || !decoded?.role || !decoded?.exp) return null;
    if (decoded.exp * 1000 <= Date.now()) return null;
    return decoded;
  } catch {
    return null;
  }
}

function getStoredName(userId) {
  try {
    const profile = JSON.parse(localStorage.getItem("medicio:profile"));
    return profile?.id === userId && typeof profile?.name === "string"
      ? profile.name
      : null;
  } catch {
    return null;
  }
}

function getInitialSession() {
  const token = localStorage.getItem("token");
  if (!token) return null;

  const user = decodeSession(token);
  if (!user) {
    localStorage.removeItem("token");
    localStorage.removeItem("medicio:profile");
    return null;
  }

  const name = getStoredName(user.id);
  return { token, user: name ? { ...user, name } : user };
}

export function AuthProvider({ children }) {
  const [session, setSession] = useState(getInitialSession);

  const logout = useCallback(() => {
    localStorage.removeItem("token");
    localStorage.removeItem("medicio:profile");
    setSession(null);
  }, []);

  const login = useCallback((token, profile = null) => {
    const decoded = decodeSession(token);
    if (!decoded) throw new Error("The service returned an invalid session.");
    const name = typeof profile?.name === "string" ? profile.name : null;
    localStorage.setItem("token", token);
    if (name) {
      localStorage.setItem("medicio:profile", JSON.stringify({ id: decoded.id, name }));
    } else {
      localStorage.removeItem("medicio:profile");
    }
    setSession({ token, user: name ? { ...decoded, name } : decoded });
  }, []);

  useEffect(() => {
    const handleUnauthorized = () => logout();
    window.addEventListener("auth:unauthorized", handleUnauthorized);
    return () => window.removeEventListener("auth:unauthorized", handleUnauthorized);
  }, [logout]);

  useEffect(() => {
    if (!session?.user?.exp) return undefined;
    const remaining = session.user.exp * 1000 - Date.now();
    const timeout = window.setTimeout(logout, Math.max(remaining, 0));
    return () => window.clearTimeout(timeout);
  }, [session, logout]);

  const value = useMemo(
    () => ({
      user: session?.user || null,
      token: session?.token || null,
      login,
      logout,
    }),
    [session, login, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
