import { apiRequest } from "./apiClient";

export const getAppointments = (signal) =>
  apiRequest("/appointment/getAppointments", { authenticated: true, signal });

export const bookAppointment = (appointment) =>
  apiRequest("/appointment/bookAppointment", {
    method: "POST",
    body: appointment,
    authenticated: true,
  });

export const cancelAppointment = (id) =>
  apiRequest(`/appointment/cancelAppointment/${encodeURIComponent(id)}`, {
    method: "DELETE",
    authenticated: true,
  });
