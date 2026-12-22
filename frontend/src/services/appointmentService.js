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

export const getAdminAppointments = ({
  page,
  limit,
  status,
  doctor,
  date,
  search,
  signal,
} = {}) => {
  const params = new URLSearchParams();
  if (page !== undefined) params.set("page", String(page));
  if (limit !== undefined) params.set("limit", String(limit));
  if (status) params.set("status", status);
  if (doctor) params.set("doctor", doctor);
  if (date) params.set("date", date);
  if (search) params.set("search", search);
  const query = params.toString();
  return apiRequest(
    `/appointment/admin/appointments${query ? `?${query}` : ""}`,
    { authenticated: true, signal }
  );
};

export const getAppointmentStats = (signal) =>
  apiRequest("/appointment/admin/appointments/stats", {
    authenticated: true,
    signal,
  });

export const updateAppointmentStatus = (id, status) =>
  apiRequest(
    `/appointment/admin/appointments/${encodeURIComponent(id)}/status`,
    {
      method: "PATCH",
      body: { status },
      authenticated: true,
    }
  );
