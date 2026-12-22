import { apiRequest } from "./apiClient";

export const getDoctors = (signal) =>
  apiRequest("/doctor/allDoctors", { signal });

export const getDoctor = (id, signal) =>
  apiRequest(`/doctor/getDoctor/${encodeURIComponent(id)}`, { signal });

export const getDoctorsBySpecialty = (specialty, signal) =>
  apiRequest(
    `/doctor/doctor/bySpecialty/${encodeURIComponent(specialty)}`,
    { signal }
  );

export const getDoctorCount = (signal) =>
  apiRequest("/doctor/count", { signal });

export const createDoctor = (formData) =>
  apiRequest("/doctor/addDoctors", {
    method: "POST",
    body: formData,
    authenticated: true,
  });
