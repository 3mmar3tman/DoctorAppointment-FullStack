import { apiRequest } from "./apiClient";

export const signIn = (credentials) =>
  apiRequest("/user/signin", { method: "POST", body: credentials });

export const register = (details) =>
  apiRequest("/user/register", { method: "POST", body: details });
